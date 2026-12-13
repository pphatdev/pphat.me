import type { Metadata } from 'next';
import { AuthSheet } from '@/shared/components/auth/auth-sheet';

export const metadata: Metadata = {
    title: 'Sign in',
    robots: { index: false, follow: false },
};

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string | string[] }> }) {
    const { next } = await searchParams;
    return <AuthSheet mode="login" next={typeof next === 'string' ? next : undefined} />;
}
