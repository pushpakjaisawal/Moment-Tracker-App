import NextAuth from "next-auth"
import Google from "next-auth/providers/google"

export const { handlers, signIn, signOut, auth } = NextAuth({
  providers: [Google({
    clientId: process.env.GOOGLE_CLIENT_ID,
    clientSecret: process.env.GOOGLE_CLIENT_SECRET,
    authorization: {
      params: {
        scope: "openid email profile https://www.googleapis.com/auth/calendar.events.readonly",
        access_type: "offline",
        prompt: "consent",
      },
    },
  })],
  callbacks: {
    async jwt({ token, account }) {
      // CRITICAL: Save the access token to the JWT right after login
      if (account) {
        token.accessToken = account.access_token
      }
      return token
    },
        async session({ session, token }: any) {
      if (token && session.user) {
        // CRITICAL: Map the Google ID to the session user ID
        session.user.id = token.sub; 
        session.accessToken = token.accessToken
      }
      return session
    },
  },
})