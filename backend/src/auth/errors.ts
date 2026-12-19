// Error na ligtas ipakita sa user. Ang mensahe nito ay ibabalik sa frontend.
export class AuthError extends Error {
  constructor(message: string) {
    super(message)
    this.name = 'AuthError'
  }
}
