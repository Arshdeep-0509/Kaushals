import type { FAQPage, WithContext } from 'schema-dts';

import { JsonLd } from '@/components/common/json-ld';
import { formatDate } from '@/lib/account/format';
import { ROUTES, type InfoPageHandle } from '@/lib/constants';
import { getSizeChart } from '@/lib/data';
import { prepareBody, type PreparedBody } from '@/lib/pages/content';
import type { Block, BlockOf, Page } from '@/lib/pages/types';

import { ImageBand, PageBlock } from './blocks';
import { FaqList } from './faq-list';
import { HelpNav } from './help-nav';
import { PageHero, QuestionCallout, TocDisclosure, TocSidebar } from './page-parts';
import { SizeTables } from './size-tables';

const ofType = <T extends Block['type']>(blocks: Block[], type: T) =>
  blocks.filter((block): block is BlockOf<T> => block.type === type);

/** Hero, then the help links (sidebar on lg, pills below) beside the page's own column. */
export function HelpLayout({
  page,
  children,
}: {
  page: Pick<Page, 'eyebrow' | 'title' | 'titleItalic'> & { href: string };
  children: React.ReactNode;
}) {
  return (
    <>
      <PageHero
        eyebrow={page.eyebrow}
        title={page.title}
        italic={page.titleItalic}
        path={page.href}
      />
      <div className="lg:container-site lg:flex lg:max-w-[1200px] lg:items-start lg:gap-12 lg:pt-14 lg:pb-24">
        <HelpNav current={page.href} />
        <div className="px-5 pt-6 pb-10 md:mx-auto md:max-w-[680px] md:px-0 md:pt-10 md:pb-16 lg:m-0 lg:max-w-none lg:min-w-0 lg:flex-1 lg:p-0">
          {children}
        </div>
      </div>
    </>
  );
}

/* ------------------------------------------------------------------ Templates */

function faqJsonLd(groups: BlockOf<'faqGroup'>[]): WithContext<FAQPage> {
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: groups.flatMap((group) =>
      group.items.map((item) => ({
        '@type': 'Question' as const,
        name: item.q,
        acceptedAnswer: { '@type': 'Answer' as const, text: item.a },
      })),
    ),
  };
}

function FaqTemplate({ blocks }: PreparedBody) {
  const groups = ofType(blocks, 'faqGroup');
  return (
    <div className="flex flex-col gap-8 md:gap-9 lg:gap-10">
      <JsonLd data={faqJsonLd(groups)} />
      <FaqList groups={groups} />
      <QuestionCallout />
    </div>
  );
}

async function SizeGuideTemplate({ blocks }: PreparedBody) {
  const charts = await Promise.all(
    ofType(blocks, 'sizeTable').map((block) => getSizeChart(block.productType)),
  );
  return (
    <div className="flex flex-col gap-10 lg:max-w-[760px] lg:gap-12">
      {/* Keeps the outline whole above the table captions. */}
      <section aria-labelledby="size-charts">
        <h2 id="size-charts" className="sr-only">
          Size charts
        </h2>
        <SizeTables charts={charts.filter((chart) => chart !== null)} />
      </section>
      {blocks.map((block, index) => (
        <PageBlock key={index} block={block} />
      ))}
      <QuestionCallout />
    </div>
  );
}

/** Policies: text with "On this page" beside it on wide screens, above it otherwise. */
function DefaultTemplate({ blocks, toc, updatedAt }: PreparedBody & { updatedAt: string }) {
  return (
    <div className="xl:flex xl:items-start xl:gap-12">
      <div className="flex min-w-0 flex-col gap-6 md:gap-7 lg:max-w-[680px] xl:flex-1">
        <p className="text-13 text-brown-soft">
          Last updated <time dateTime={updatedAt}>{formatDate(updatedAt)}</time>
        </p>
        <TocDisclosure entries={toc} />
        {blocks.map((block, index) => (
          <PageBlock key={index} block={block} />
        ))}
        <div className="mt-4 md:mt-6">
          <QuestionCallout />
        </div>
      </div>
      <TocSidebar entries={toc} />
    </div>
  );
}

/** Editorial: full width, with the help links as pills at every size. */
function AboutTemplate({ page, blocks }: { page: Page } & PreparedBody) {
  return (
    <>
      <PageHero
        eyebrow={page.eyebrow}
        title={page.title}
        italic={page.titleItalic}
        path={hrefOf(page)}
      />
      <HelpNav current={hrefOf(page)} pillsOnly />
      {page.band ? <ImageBand image={page.band} /> : null}
      <div className="flex flex-col gap-12 py-12 md:gap-16 md:py-16 lg:gap-24 lg:py-24">
        {blocks.map((block, index) => (
          <PageBlock key={index} block={block} />
        ))}
      </div>
    </>
  );
}

const hrefOf = (page: Page) => ROUTES.page(page.handle as InfoPageHandle);

/** A content page, by template. */
export function ContentPage({ page }: { page: Page }) {
  const body = prepareBody(page.body);
  if (page.template === 'about') return <AboutTemplate page={page} {...body} />;
  return (
    <HelpLayout page={{ ...page, href: hrefOf(page) }}>
      {page.template === 'faq' ? (
        <FaqTemplate {...body} />
      ) : page.template === 'size-guide' ? (
        <SizeGuideTemplate {...body} />
      ) : (
        <DefaultTemplate {...body} updatedAt={page.updatedAt} />
      )}
    </HelpLayout>
  );
}
