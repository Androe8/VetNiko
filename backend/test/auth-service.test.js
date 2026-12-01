import assert from 'node:assert/strict'
import test from 'node:test'
import { ObjectId } from 'mongodb'
import { AuthService } from '../src/services/auth-service.js'

function createAuthServiceHarness({
  email = 'owner@example.com',
  initialOwnerEmail = 'owner@example.com',
  unassignedPetCount = 0,
} = {}) {
  const userId = new ObjectId()
  const challenges = new Map()
  const storedSessions = []
  let payload = null
  let userWrites = 0
  let claimedPetCount = 0

  const collections = {
    users: {
      async findOneAndUpdate() {
        userWrites += 1
        return {
          _id: userId,
          email,
          name: 'Owner',
        }
      },
    },
    sessions: {
      async insertOne(session) {
        storedSessions.push(session)
      },
    },
    googleAuthChallenges: {
      async insertOne(challenge) {
        challenges.set(challenge.nonceHash, challenge)
      },
      async deleteOne(query) {
        const challenge = challenges.get(query.nonceHash)
        if (!challenge || challenge.expiresAt <= query.expiresAt.$gt) {
          return { deletedCount: 0 }
        }
        challenges.delete(query.nonceHash)
        return { deletedCount: 1 }
      },
    },
    pets: {
      async countDocuments() {
        return unassignedPetCount - claimedPetCount
      },
      async updateMany(_filter, update) {
        claimedPetCount = unassignedPetCount
        this.ownerId = update.$set.ownerId
      },
    },
  }
  const mongoDatabase = {
    database: { collection: (name) => collections[name] },
    client: {
      startSession() {
        return {
          async withTransaction(callback) {
            return callback()
          },
          async endSession() {},
        }
      },
    },
  }
  const googleAuthClient = {
    async verifyIdToken({ idToken, audience }) {
      assert.equal(idToken, 'verified-id-token')
      assert.equal(audience, 'test-client-id')
      return { getPayload: () => payload }
    },
  }
  const authService = new AuthService({
    mongoDatabase,
    googleClientId: 'test-client-id',
    initialOwnerEmail,
    googleAuthClient,
  })

  return {
    authService,
    setPayload(value) {
      payload = value
    },
    getUserWrites: () => userWrites,
    getClaimedPetCount: () => claimedPetCount,
    getStoredSessions: () => storedSessions,
  }
}

test('Google sign-in consumes a one-time challenge and creates a hashed session', async () => {
  const harness = createAuthServiceHarness()
  const nonce = await harness.authService.createGoogleNonce()
  harness.setPayload({
    sub: 'google-subject',
    email: 'owner@example.com',
    email_verified: true,
    nonce,
    name: 'Owner',
  })

  const result = await harness.authService.signInWithGoogle('verified-id-token', nonce)

  assert.equal(result.user.email, 'owner@example.com')
  assert.equal(harness.getUserWrites(), 1)
  assert.equal(harness.getStoredSessions().length, 1)
  assert.notEqual(harness.getStoredSessions()[0].tokenHash, result.sessionToken)
  await assert.rejects(
    harness.authService.signInWithGoogle('verified-id-token', nonce),
    (error) => error.code === 'INVALID_GOOGLE_CHALLENGE',
  )
})

test('only the configured Google account can claim unassigned pets', async () => {
  const harness = createAuthServiceHarness({
    email: 'other@example.com',
    unassignedPetCount: 2,
  })
  const nonce = await harness.authService.createGoogleNonce()
  harness.setPayload({
    sub: 'other-google-subject',
    email: 'other@example.com',
    email_verified: true,
    nonce,
    name: 'Other',
  })

  await assert.rejects(
    harness.authService.signInWithGoogle('verified-id-token', nonce),
    (error) => error.statusCode === 403 && error.code === 'INITIAL_OWNER_REQUIRED',
  )
  assert.equal(harness.getUserWrites(), 0)
  assert.equal(harness.getClaimedPetCount(), 0)
})

test('the configured owner claims unassigned pets during Google sign-in', async () => {
  const harness = createAuthServiceHarness({ unassignedPetCount: 3 })
  const nonce = await harness.authService.createGoogleNonce()
  harness.setPayload({
    sub: 'owner-google-subject',
    email: 'owner@example.com',
    email_verified: true,
    nonce,
    name: 'Owner',
  })

  await harness.authService.signInWithGoogle('verified-id-token', nonce)

  assert.equal(harness.getClaimedPetCount(), 3)
})
