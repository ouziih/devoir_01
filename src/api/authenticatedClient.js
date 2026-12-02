import axios from 'axios'
import { installAuthRefresh } from './authRefresh'

const authenticatedClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? 'http://localhost:3000',
  headers: {
    'Content-Type': 'application/json',
  },
})

installAuthRefresh(authenticatedClient, (response) => response.data)

export function authConfig(token, signal) {
  return {
    ...(token ? { headers: { Authorization: `Bearer ${token}` } } : {}),
    ...(signal ? { signal } : {}),
  }
}

export default authenticatedClient
