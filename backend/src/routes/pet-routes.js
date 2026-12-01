import {
  createPetBodySchema,
  petIdParamsSchema,
  updatePetBodySchema,
} from '../schemas/pet-schemas.js'
import {
  createReminderBodySchema,
  petReminderParamsSchema,
  reminderParamsSchema,
  updateReminderBodySchema,
} from '../schemas/reminder-schemas.js'

async function normalizeTextFields(request, fields) {
  if (!request.body || typeof request.body !== 'object') return

  for (const field of fields) {
    if (typeof request.body[field] === 'string') {
      request.body[field] = request.body[field].trim()
    }
  }
}

export default async function petRoutes(app, { petService }) {
  app.get('/', async () => petService.listPets())

  app.post('/', {
    schema: { body: createPetBodySchema },
    preValidation: (request) => normalizeTextFields(request, ['name', 'breed']),
  }, async (request, reply) => {
    const pet = await petService.createPet(request.body)
    return reply.code(201).send(pet)
  })

  app.get('/:petId', {
    schema: { params: petIdParamsSchema },
  }, async (request) => petService.findPetById(request.params.petId))

  app.patch('/:petId', {
    schema: {
      params: petIdParamsSchema,
      body: updatePetBodySchema,
    },
    preValidation: (request) => normalizeTextFields(request, ['name', 'breed']),
  }, async (request) => petService.updatePet(request.params.petId, request.body))

  app.delete('/:petId', {
    schema: { params: petIdParamsSchema },
  }, async (request, reply) => {
    await petService.deletePet(request.params.petId)
    return reply.code(204).send()
  })

  app.get('/:petId/reminders', {
    schema: { params: petReminderParamsSchema },
  }, async (request) => petService.listReminders(request.params.petId))

  app.post('/:petId/reminders', {
    schema: {
      params: petReminderParamsSchema,
      body: createReminderBodySchema,
    },
    preValidation: (request) => normalizeTextFields(request, ['title']),
  }, async (request, reply) => {
    const reminder = await petService.createReminder(request.params.petId, request.body)
    return reply.code(201).send(reminder)
  })

  app.patch('/:petId/reminders/:reminderId', {
    schema: {
      params: reminderParamsSchema,
      body: updateReminderBodySchema,
    },
    preValidation: (request) => normalizeTextFields(request, ['title']),
  }, async (request) => petService.updateReminder(
    request.params.petId,
    request.params.reminderId,
    request.body,
  ))

  app.delete('/:petId/reminders/:reminderId', {
    schema: { params: reminderParamsSchema },
  }, async (request, reply) => {
    await petService.deleteReminder(request.params.petId, request.params.reminderId)
    return reply.code(204).send()
  })
}
