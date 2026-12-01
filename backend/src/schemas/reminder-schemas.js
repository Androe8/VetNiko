const reminderTypeSchema = {
  type: 'string',
  enum: ['Vacuna', 'Desparasitación', 'Cita veterinaria', 'Medicamento', 'Otro'],
}

const reminderTitleSchema = {
  type: 'string',
  minLength: 1,
  maxLength: 80,
}

const reminderDateSchema = {
  type: 'string',
  format: 'date',
}

const reminderProperties = {
  title: reminderTitleSchema,
  type: reminderTypeSchema,
  date: reminderDateSchema,
}

const migrationProperties = {
  migrationKey: { type: 'string', minLength: 1, maxLength: 200 },
  completed: { type: 'boolean' },
}

export const reminderParamsSchema = {
  type: 'object',
  required: ['petId', 'reminderId'],
  additionalProperties: false,
  properties: {
    petId: { type: 'string', minLength: 1, maxLength: 128 },
    reminderId: { type: 'string', minLength: 1, maxLength: 128 },
  },
}

export const petReminderParamsSchema = {
  type: 'object',
  required: ['petId'],
  additionalProperties: false,
  properties: {
    petId: { type: 'string', minLength: 1, maxLength: 128 },
  },
}

export const createReminderBodySchema = {
  type: 'object',
  required: ['title', 'type', 'date'],
  additionalProperties: false,
  properties: {
    ...reminderProperties,
    ...migrationProperties,
  },
}

export const updateReminderBodySchema = {
  type: 'object',
  minProperties: 1,
  additionalProperties: false,
  properties: {
    ...reminderProperties,
    completed: { type: 'boolean' },
  },
}
