export class ApiError extends Error {
  constructor(statusCode, code, message, options) {
    super(message, options)
    this.name = 'ApiError'
    this.statusCode = statusCode
    this.code = code
  }
}

export class PersistenceNotConfiguredError extends ApiError {
  constructor() {
    super(
      503,
      'PERSISTENCE_NOT_CONFIGURED',
      'MongoDB todavía no está conectado. Los datos no se han guardado.',
    )
    this.name = 'PersistenceNotConfiguredError'
  }
}
