export const petsCollectionDefinition = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: [
        'ownerId',
        'name',
        'species',
        'breed',
        'birthDate',
        'weight',
        'createdAt',
        'updatedAt',
      ],
      properties: {
        ownerId: { bsonType: 'objectId' },
        name: { bsonType: 'string', minLength: 1, maxLength: 40 },
        species: { bsonType: 'string', enum: ['perro', 'gato', 'otro'] },
        breed: { bsonType: 'string', maxLength: 60 },
        birthDate: { bsonType: 'string', maxLength: 10 },
        weight: {
          bsonType: ['double', 'int', 'long', 'decimal', 'null'],
          minimum: 0.1,
          maximum: 200,
        },
        migrationKey: { bsonType: 'string', maxLength: 200 },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
}

export const usersCollectionDefinition = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['googleId', 'email', 'name', 'createdAt', 'updatedAt'],
      properties: {
        googleId: { bsonType: 'string', minLength: 1, maxLength: 255 },
        email: { bsonType: 'string', minLength: 3, maxLength: 320 },
        name: { bsonType: 'string', minLength: 1, maxLength: 120 },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
}

export const sessionsCollectionDefinition = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['tokenHash', 'userId', 'createdAt', 'expiresAt'],
      properties: {
        tokenHash: { bsonType: 'string', minLength: 64, maxLength: 64 },
        userId: { bsonType: 'objectId' },
        createdAt: { bsonType: 'date' },
        expiresAt: { bsonType: 'date' },
      },
    },
  },
}

export const googleAuthChallengesCollectionDefinition = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['nonceHash', 'createdAt', 'expiresAt'],
      properties: {
        nonceHash: { bsonType: 'string', minLength: 64, maxLength: 64 },
        createdAt: { bsonType: 'date' },
        expiresAt: { bsonType: 'date' },
      },
    },
  },
}

export const remindersCollectionDefinition = {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['petId', 'title', 'type', 'date', 'completed', 'createdAt', 'updatedAt'],
      properties: {
        petId: { bsonType: 'objectId' },
        title: { bsonType: 'string', minLength: 1, maxLength: 80 },
        type: {
          bsonType: 'string',
          enum: ['Vacuna', 'Desparasitación', 'Cita veterinaria', 'Medicamento', 'Otro'],
        },
        date: { bsonType: 'date' },
        completed: { bsonType: 'bool' },
        migrationKey: { bsonType: 'string', maxLength: 200 },
        createdAt: { bsonType: 'date' },
        updatedAt: { bsonType: 'date' },
      },
    },
  },
}
