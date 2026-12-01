const speciesSchema = {
  type: 'string',
  enum: ['perro', 'gato', 'otro'],
}

const nameSchema = {
  type: 'string',
  minLength: 1,
  maxLength: 40,
}

const breedSchema = {
  type: 'string',
  maxLength: 60,
}

const birthDateSchema = {
  anyOf: [
    { type: 'string', format: 'date' },
    { type: 'string', maxLength: 0 },
  ],
}

const weightSchema = {
  anyOf: [
    { type: 'number', minimum: 0.1, maximum: 200 },
    { type: 'null' },
  ],
}

const migrationKeySchema = {
  type: 'string',
  minLength: 1,
  maxLength: 200,
}

const petProperties = {
  name: nameSchema,
  species: speciesSchema,
  breed: breedSchema,
  birthDate: birthDateSchema,
  weight: weightSchema,
}

const createPetProperties = {
  ...petProperties,
  migrationKey: migrationKeySchema,
}

export const petIdParamsSchema = {
  type: 'object',
  required: ['petId'],
  additionalProperties: false,
  properties: {
    petId: { type: 'string', minLength: 1, maxLength: 128 },
  },
}

export const createPetBodySchema = {
  type: 'object',
  required: ['name', 'species'],
  additionalProperties: false,
  properties: createPetProperties,
}

export const updatePetBodySchema = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  properties: petProperties,
}
