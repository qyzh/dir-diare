import 'server-only'

import type { NextAuthOptions, Profile } from 'next-auth'
import GithubProvider from 'next-auth/providers/github'

// next-auth v4 types the callback profile as the base Profile (no id/login);
// the GitHub provider actually sends both, so narrow via a structural type.
type GithubProfileLike = Profile & {
    id?: number | string
    login?: string
}

export const authOptions: NextAuthOptions = {
    providers: [
        GithubProvider({
            clientId: process.env.GITHUB_ID ?? '',
            clientSecret: process.env.GITHUB_SECRET ?? '',
        }),
    ],
    callbacks: {
        async signIn({ profile }) {
            // Fail-closed: missing/empty env denies all sign-ins.
            const adminId = process.env.ADMIN_GITHUB_ID
            const gh = profile as GithubProfileLike | undefined
            const githubId = gh?.id !== undefined ? String(gh.id) : undefined
            if (adminId && githubId && githubId === adminId) {
                return true
            } else {
                return '/unauthorized'
            }
        },
        async session({ session, token }) {
            // Propagate immutable GitHub numeric id; leave name untouched.
            if (session?.user) {
                session.user.githubId = token.githubId as string | undefined
            }
            return session
        },
        async jwt({ token, profile }) {
            // Store immutable numeric id plus login for display only.
            const gh = profile as GithubProfileLike | undefined
            if (gh?.id !== undefined) {
                token.githubId = String(gh.id)
            }
            if (gh?.login !== undefined) {
                token.login = String(gh.login)
            }
            return token
        },
    },
}
