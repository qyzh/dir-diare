import type { Metadata } from 'next'
import Footer from '@/components/shell/footer'
import { TStagger, TStaggerLine } from '@/components/motion/t-stagger'
import { TTilt } from '@/components/motion/t-tilt'
import { PageHeader } from '@/components/shell/page-header'
import { AboutJsonLd } from '@/components/article/json-ld'
import { buildPageMetadata } from '@/lib/shared/seo'

const ABOUT_DESCRIPTION =
    'Personal journal by qyzh — writing, art, and digital notes from a corner of the internet.'

export const metadata: Metadata = buildPageMetadata({
    title: 'About',
    description: ABOUT_DESCRIPTION,
    path: '/about',
    ogSummary: ABOUT_DESCRIPTION,
})

const CONTENT_TYPES = ['writing', 'art', 'notes', 'music']

const NAME_PARTS = [
    {
        part: 'dir',
        meaning: 'directory',
        body: (
            <>
                Short for <em>directory</em> in programming — where we dump
                files. In this case, it&apos;s where I dump thoughts, rants,
                ideas, and brain-farts.
            </>
        ),
    },
    {
        part: 'diare',
        meaning: 'diary × diarrhoea',
        body: (
            <>
                A cheeky twist on &quot;diary&quot; that literally means{' '}
                <em>diarrhoea</em> in Indonesian. My thoughts rush out in...
                uncontrollable bursts. (Also: I actually get it from milk.)
            </>
        ),
    },
]

export default function Page() {
    return (
        <>
            <main>
                <AboutJsonLd description={ABOUT_DESCRIPTION} />
                <PageHeader
                    title="About"
                    celestial="polaris"
                    description="I'm qyzh. I write, make digital art, and keep notes about things I find interesting."
                    command="whoami"
                    count={CONTENT_TYPES.join(', ')}
                />

                <section className="pt-10">
                    <TStagger delay={160} className="mb-4">
                        <TStaggerLine index={1} className="block">
                            <h2 className="font-serif text-3xl text-text-bright">
                                Why the name dir-diare?
                            </h2>
                        </TStaggerLine>
                    </TStagger>

                    <TStagger delay={200}>
                        <TStaggerLine index={1} className="block">
                            <p className="max-w-[60ch] text-prose leading-prose text-text-mid">
                                It started with the classic <em>dear diary</em>{' '}
                                idea. Sweet, right? But then I thought — nah,
                                too plain. Needs more nerd... and maybe a bit
                                more toilet humour. So came{' '}
                                <strong className="font-serif font-normal text-text-bright">
                                    dir<span className="text-accent">—</span>
                                    diare
                                </strong>
                                :
                            </p>
                        </TStaggerLine>
                        <TStaggerLine index={2} className="block">
                            <div className="mt-6 mb-8 grid grid-cols-1 gap-px border border-line bg-line sm:grid-cols-2">
                                {NAME_PARTS.map(({ part, meaning, body }) => (
                                    <TTilt key={part} className="bg-bg-card">
                                        <div className="bg-bg-card px-6 py-[22px]">
                                            <p className="mb-2 font-serif text-sm text-accent">
                                                {part}
                                            </p>
                                            <p className="mb-3 font-serif text-[1.375rem] leading-[1.2] text-text-bright">
                                                {meaning}
                                            </p>
                                            <p className="text-sm leading-[1.75] text-text-mid">
                                                {body}
                                            </p>
                                        </div>
                                    </TTilt>
                                ))}
                            </div>
                        </TStaggerLine>
                        <TStaggerLine index={3} className="block">
                            <p className="max-w-[60ch] text-prose leading-prose text-text-mid">
                                So yeah — this is my mental dump folder. Raw,
                                weird, and sometimes mildly alarming. Read at
                                your own risk, and maybe bring some digital
                                tissues.
                            </p>
                            <p
                                className="mt-4 -rotate-2 text-hand-lg leading-none text-accent/85"
                                style={{
                                    fontFamily:
                                        'var(--font-reenie-beanie), cursive',
                                }}
                            >
                                qyzh
                            </p>
                        </TStaggerLine>
                    </TStagger>
                </section>
            </main>
            <TStagger delay={120} revealOnView>
                <TStaggerLine index={1} className="block">
                    <Footer />
                </TStaggerLine>
            </TStagger>
        </>
    )
}
