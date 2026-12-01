import { createContext } from 'react'

export enum UserRole {
  ADMIN = 'ADMIN',
  USER = 'USER',
  DEMO_USER = 'DEMO_USER',
}

export interface UserContextData {
  username: string
  role: UserRole
}

export interface AuthContextType {
  user: UserContextData | null
  isAuthenticated: boolean
  isLoading: boolean
  login: (username: string, password: string) => Promise<void>
  register: (username: string, password: string) => Promise<void>
  loginAsDemo: () => Promise<void>
  logout: (sessionExpiredMessage?: string) => void
}

export const AuthContext = createContext<AuthContextType | null>(null)
