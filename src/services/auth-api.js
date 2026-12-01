import request from './api-client.js'

export const authApi = {
  getGoogleNonce() {
    return request('/auth/google/nonce')
  },

  getCurrentUser() {
    return request('/auth/me')
  },

  signInWithGoogle(credential, nonce) {
    return request('/auth/google', {
      method: 'POST',
      body: JSON.stringify({ credential, nonce }),
    })
  },

  signOut() {
    return request('/auth/logout', { method: 'POST' })
  },
}
