import NextAuth from "next-auth"
import Google from "next-auth/providers/google"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [
    Google({
      clientId: process.env.GOOGLE_CLIENT_ID,
      clientSecret: process.env.GOOGLE_CLIENT_SECRET,
      authorization: {
        params: {
          // CRITICAL: We only ask for read access. Never ask for more than you need.
          scope: "openid email profile https://www.googleapis.com/auth/calendar.events.readonly",
          access_type: "offline", // MANDATORY: Forces Google to return a Refresh Token
          prompt: "consent",       // MANDATORY: Ensures the Refresh Token is returned on first login
        },
      },
    }),
  ],
  callbacks: {
    async jwt({ token, account }) {
      // When the user first logs in, Google gives us the tokens. 
      // We must save them to the JWT cookie.
      if (account) {
        token.accessToken = account.access_token
        token.refreshToken = account.refresh_token
        token.expiresAt = account.expires_at
      }
      return token
    },
    async session({ session, token }: any) {
      // We pass the tokens from the JWT into the session object 
      // so our Server Actions and API routes can use them.
      if (token) {
        session.accessToken = token.accessToken
        session.refreshToken = token.refreshToken
        session.expiresAt = token.expiresAt
      }
      return session
    },
  },
})