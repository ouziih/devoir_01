import axios from 'axios'
import { installAuthRefresh } from './authRefresh'

const BACKEND_URL = import.meta.env.VITE_API_URL ?? 'http://localhost:3000'

const httpClient = axios.create({
  baseURL: BACKEND_URL,
  headers: {
    'Content-Type': 'application/json',
  },
})

installAuthRefresh(httpClient, (response) => response.data.data)

export default httpClient

