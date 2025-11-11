export const authConfig = {
  accessToken: {
    expiresIn: process.env.ACCESS_TOKEN_EXPIRES_IN || '15m', // 10-15 min
    secret: process.env.ACCESS_TOKEN_SECRET || 'change-me-in-production',
  },
  refreshToken: {
    expiresIn: process.env.REFRESH_TOKEN_EXPIRES_IN || '14d', // 7-14 days
    secret: process.env.REFRESH_TOKEN_SECRET || 'change-me-in-production',
    cookieName: 'refresh_token',
    httpOnly: true,
    secure: process.env.NODE_ENV === 'production',
    sameSite: 'strict' as const,
  },
} as const

