import { createHash, randomBytes } from 'node:crypto'
import { OAuth2Client } from 'google-auth-library'
import { ApiError } from '../errors/api-error.js'

const SESSION_DURATION_MS = 7 * 24 * 60 * 60 * 1000

function hashSessionToken(token) {
  return createHash('sha256').update(token).digest('hex')
}

function toUserResponse(user) {
  return {
    id: user._id.toString(),
    email: user.email,
    name: user.name,
  }
}

export class AuthService {
  constructor({
    mongoDatabase,
    googleClientId,
    initialOwnerEmail = '',
    googleAuthClient = new OAuth2Client(googleClientId),
  }) {
    const database = mongoDatabase.database
    this.users = database.collection('users')
    this.sessions = database.collection('sessions')
    this.challenges = database.collection('googleAuthChallenges')
    this.pets = database.collection('pets')
    this.client = mongoDatabase.client
    this.googleClientId = googleClientId
    this.initialOwnerEmail = initialOwnerEmail.trim().toLowerCase()
    this.googleClient = googleAuthClient
  }

  async createGoogleNonce() {
    const nonce = randomBytes(32).toString('base64url')
    const now = new Date()
    await this.challenges.insertOne({
      nonceHash: hashSessionToken(nonce),
      createdAt: now,
      expiresAt: new Date(now.getTime() + 5 * 60 * 1000),
    })
    return nonce
  }

  async signInWithGoogle(credential, nonce) {
    if (!this.googleClientId) {
      throw new ApiError(
        503,
        'GOOGLE_AUTH_NOT_CONFIGURED',
        'El inicio de sesión con Google todavía no está configurado.',
      )
    }

    let payload
    try {
      const ticket = await this.googleClient.verifyIdToken({
        idToken: credential,
        audience: this.googleClientId,
      })
      payload = ticket.getPayload()
    } catch (error) {
      throw new ApiError(401, 'INVALID_GOOGLE_CREDENTIAL', 'No se pudo verificar la cuenta de Google.', {
        cause: error,
      })
    }

    if (
      !payload?.sub ||
      !payload.email ||
      payload.email_verified !== true ||
      payload.nonce !== nonce
    ) {
      throw new ApiError(
        401,
        'UNVERIFIED_GOOGLE_ACCOUNT',
        'La cuenta de Google debe tener un correo verificado.',
      )
    }

    const now = new Date()
    const email = payload.email.trim().toLowerCase()
    const hasUnassignedPets = await this.pets.countDocuments({
      ownerId: { $exists: false },
    }) > 0

    if (hasUnassignedPets && !this.initialOwnerEmail) {
      throw new ApiError(
        503,
        'INITIAL_OWNER_NOT_CONFIGURED',
        'Configura INITIAL_OWNER_EMAIL antes de vincular los registros existentes.',
      )
    }

    if (hasUnassignedPets && email !== this.initialOwnerEmail) {
      throw new ApiError(
        403,
        'INITIAL_OWNER_REQUIRED',
        'Los registros existentes solo pueden vincularse a la cuenta inicial configurada.',
      )
    }

    const consumedChallenge = await this.challenges.deleteOne({
      nonceHash: hashSessionToken(nonce),
      expiresAt: { $gt: now },
    })
    if (consumedChallenge.deletedCount !== 1) {
      throw new ApiError(
        401,
        'INVALID_GOOGLE_CHALLENGE',
        'La solicitud de inicio de sesión expiró. Inténtalo de nuevo.',
      )
    }

    const user = await this.users.findOneAndUpdate(
      { googleId: payload.sub },
      {
        $set: {
          email,
          name: payload.name?.trim() || email,
          updatedAt: now,
        },
        $setOnInsert: { createdAt: now },
      },
      { upsert: true, returnDocument: 'after' },
    )

    if (email === this.initialOwnerEmail) {
      await this.#claimUnassignedPets(user._id)
    }

    const sessionToken = randomBytes(32).toString('base64url')
    await this.sessions.insertOne({
      tokenHash: hashSessionToken(sessionToken),
      userId: user._id,
      createdAt: now,
      expiresAt: new Date(now.getTime() + SESSION_DURATION_MS),
    })

    return {
      user: toUserResponse(user),
      sessionToken,
    }
  }

  async findUserForSession(sessionToken) {
    if (!sessionToken) return null

    const session = await this.sessions.findOne({
      tokenHash: hashSessionToken(sessionToken),
      expiresAt: { $gt: new Date() },
    })
    if (!session) return null

    const user = await this.users.findOne({ _id: session.userId })
    return user ? toUserResponse(user) : null
  }

  async signOut(sessionToken) {
    if (!sessionToken) return
    await this.sessions.deleteOne({ tokenHash: hashSessionToken(sessionToken) })
  }

  async #claimUnassignedPets(userId) {
    const session = this.client.startSession()

    try {
      await session.withTransaction(async () => {
        await this.pets.updateMany(
          { ownerId: { $exists: false } },
          { $set: { ownerId: userId } },
          { session },
        )
      })
    } finally {
      await session.endSession()
    }
  }
}
