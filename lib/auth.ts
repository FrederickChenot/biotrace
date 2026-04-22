import NextAuth from 'next-auth'
import Credentials from 'next-auth/providers/credentials'
import bcrypt from 'bcryptjs'
import { neon } from '@neondatabase/serverless'

declare module 'next-auth' {
  interface User {
    orgId: string
    role: string
  }
  interface Session {
    user: {
      id: string
      name: string
      email: string
      orgId: string
      role: string
    }
  }
}

declare module 'next-auth/jwt' {
  interface JWT {
    id: string
    orgId: string
    role: string
  }
}

export const { handlers, signIn, signOut, auth } = NextAuth({
  session: { strategy: 'jwt' },
  pages: { signIn: '/auth/login' },
  providers: [
    Credentials({
      credentials: {
        email: { label: 'Email', type: 'email' },
        password: { label: 'Mot de passe', type: 'password' },
      },
      async authorize(credentials) {
        if (!credentials?.email || !credentials?.password) return null

        const sql = neon(process.env.DATABASE_URL!)
        const [user] = await sql`
          SELECT id, email, nom, prenom, mot_de_passe, organisation_id, role, actif
          FROM utilisateurs
          WHERE email = ${credentials.email as string}
        `

        if (!user || !user.actif) return null

        const valid = await bcrypt.compare(
          credentials.password as string,
          user.mot_de_passe as string,
        )
        if (!valid) return null

        return {
          id: user.id as string,
          name: `${user.prenom} ${user.nom}`,
          email: user.email as string,
          orgId: user.organisation_id as string,
          role: user.role as string,
        }
      },
    }),
  ],
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id!
        token.orgId = user.orgId
        token.role = user.role
      }
      return token
    },
    async session({ session, token }) {
      session.user.id = token.id
      session.user.orgId = token.orgId
      session.user.role = token.role
      return session
    },
  },
})
