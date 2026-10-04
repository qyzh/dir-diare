import Link from 'next/link'
import type { Metadata } from 'next'
import Footer from '@/components/footer'
import { TStagger, TStaggerLine } from '@/components/t-stagger'
import { TTilt } from '@/components/t-tilt'
import Image from 'next/image'

export const metadata: Metadata = {
    title: 'About',
    description:
        'Personal journal by qyzh — writing, art, and digital notes from a corner of the internet.',
    alternates: { canonical: '/about' },
}

const CONTENT_TYPES = ['writing', 'art', 'notes', 'music']

export default function Page() {
    return (
        <main>
            {/* ── Identity block — synced with shell (shell owns 0/40ms → page starts at 80ms) */}
            <section>
                <TStagger delay={80}>
                    <TStaggerLine index={1} className="pb-4">
                        <Image
                            src="/images/dirabout.png"
                            alt=""
                            width={32}
                            height={32}
                            className="h-9 w-9 object-contain shrink-0 -translate-y-px [image-rendering:pixelated]"
                            aria-hidden
                        />
                    </TStaggerLine>
                    <TStaggerLine
                        index={2}
                        className="text-sm text-neutral-500 mb-2 block"
                    >
                        $ whoami
                    </TStaggerLine>
                    <TStaggerLine
                        index={3}
                        className="text-lg text-neutral-200 tracking-tight mb-4 block"
                    >
                        <span>
                            I&apos;m qyzh. I write, make digital art,
                            <br />
                            and keep notes about things I find interesting.
                        </span>
                    </TStaggerLine>
                </TStagger>

                <TStagger delay={160}>
                    <TStaggerLine index={1} className="block">
                        <div className="flex flex-wrap gap-1.5">
                            {CONTENT_TYPES.map((type) => (
                                <span
                                    key={type}
                                    className="font-body text-[9px] tracking-[0.18em] uppercase text-text-dim border border-line px-3 py-[5px]"
                                >
                                    {type}
                                </span>
                            ))}
                        </div>
                    </TStaggerLine>
                </TStagger>
            </section>

            {/* ── Name origin — continues cascade (2 lines * 40ms after identity) */}
            <section className="pt-4">
                <TStagger delay={160} className="mb-4">
                    <TStaggerLine
                        index={1}
                        className="font-serif text-2xl text-text-main"
                    >
                        <span className="inline-flex items-center gap-3">
                            <span>Why the name dir-diare?</span>
                        </span>
                    </TStaggerLine>
                </TStagger>

                <TStagger delay={200}>
                    <TStaggerLine index={1} className="block">
                        <p className="text-neutral-500">
                            It started with the classic <em>dear diary</em>{' '}
                            idea. Sweet, right? But then I thought — nah, too
                            plain. Needs more nerd... and maybe a bit more
                            toilet humour.
                        </p>

                        <p className="font-body text-[10px] tracking-[0.15em] uppercase text-text-muted mb-3">
                            So came{' '}
                            <strong className="text-text-bright not-italic">
                                dir-diare
                            </strong>
                            :
                        </p>
                    </TStaggerLine>
                    <TStaggerLine index={2} className="block">
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-px bg-line border border-line mb-8">
                            {/* DIR */}
                            <TTilt className="bg-bg-card">
                                <div className="bg-bg-card py-[22px] px-6">
                                    <p className="font-body text-[9px] tracking-[0.2em] uppercase text-text-muted mb-[10px]">
                                        <span className="text-text-dim">
                                            01
                                        </span>
                                        {'  '}/ dir
                                    </p>
                                    <p className="font-serif text-[1.375rem] not-italic text-text-bright mb-3 leading-[1.2]">
                                        directory
                                    </p>
                                    <p className="text-sm text-text-mid leading-[1.75]">
                                        Short for <em>directory</em> in
                                        programming — where we dump files. In
                                        this case, it&apos;s where I dump
                                        thoughts, rants, ideas, and brain-farts.
                                    </p>
                                </div>
                            </TTilt>

                            {/* DIARE */}
                            <TTilt className="bg-bg-card">
                                <div className="bg-bg-card py-[22px] px-6">
                                    <p className="font-body text-[9px] tracking-[0.2em] uppercase text-text-muted mb-[10px]">
                                        <span className="text-text-dim">
                                            02
                                        </span>
                                        {'  '}/ diare
                                    </p>
                                    <p className="font-serif text-[1.375rem] not-italic text-text-bright mb-3 leading-[1.2]">
                                        diary × diarrhoea
                                    </p>
                                    <p className="text-sm text-text-mid leading-[1.75]">
                                        A cheeky twist on &quot;diary&quot; that
                                        literally means <em>diarrhoea</em> in
                                        Indonesian. My thoughts rush out in...
                                        uncontrollable bursts. (Also: I actually
                                        get it from milk.)
                                    </p>
                                </div>
                            </TTilt>
                        </div>
                    </TStaggerLine>
                    <TStaggerLine index={3} className="block">
                        <p className="text-neutral-500">
                            So yeah — this is my mental dump folder. Raw, weird,
                            and sometimes mildly alarming. Read at your own
                            risk, and maybe bring some digital tissues.
                        </p>
                    </TStaggerLine>
                </TStagger>
            </section>

            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </main>
    )
}
