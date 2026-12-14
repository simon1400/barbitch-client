import {
  Accordion,
  AccordionContent,
  AccordionHeader,
  AccordionItem,
  AccordionTrigger,
} from '@radix-ui/react-accordion'
import { Container } from 'components/Container'
import { parseHtml } from 'lib/parseHtml'
import { ChevronDown } from 'lucide-react'
import { FAQSchema } from 'schemasOrg/faq'

export const Faq = ({
  data,
  title = 'FAQ',
  titleClassName,
  bare = false,
}: {
  /** Nadpis a jeho třídy — stránky mimo `DynamicContent` nemají globální styl `h2`. */
  title?: string
  titleClassName?: string
  /** Bez vlastního `Container` a spodního odsazení — blok uvnitř sloupce stránky. */
  bare?: boolean
  data: {
    item: {
      title: string
      content: string
    }[]
  }
}) => {
  if (!data || !data.item || !Array.isArray(data.item) || data.item.length === 0) {
    return null
  }

  const defaultValue = data.item[0]?.title || undefined

  const content = (
    <>
      <h2 className={titleClassName}>{title}</h2>
      {/* `collapsible`: bez něj otevřená otázka na klepnutí vůbec nereaguje (s341) */}
      <Accordion type={'single'} collapsible defaultValue={defaultValue}>
        {data.item.map((item) => (
          <AccordionItem
            key={item.title}
            className={'rounded-special-small shadow-lg bg-white mb-2.5'}
            value={item.title}
          >
            {/* Nadpis musí obalovat tlačítko, ne být uvnitř něj: <h3> v <button>
                je nevalidní vnoření a Radix navíc vyžaduje Trigger uvnitř Header. */}
            <AccordionHeader asChild>
              <h3 className={'!text-resMd1 !mb-0 !mt-0'}>
                <AccordionTrigger
                  className={
                    'p-5 text-resMd1 flex justify-between w-full items-center transition-all text-left [&[data-state=open]>svg]:rotate-180'
                  }
                >
                  {item.title}
                  <ChevronDown
                    className={
                      'h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-200'
                    }
                  />
                </AccordionTrigger>
              </h3>
            </AccordionHeader>
            {/* `forceMount`: zavřenou odpověď by Radix vůbec nevykreslil a text
                FAQ by v HTML chyběl (existoval by jen v JSON-LD). */}
            <AccordionContent
              forceMount
              className={
                'px-5 pb-0 overflow-hidden faq-content data-[state=closed]:h-0 data-[state=closed]:animate-accordion-up data-[state=open]:animate-accordion-down'
              }
            >
              {parseHtml(item.content)}
            </AccordionContent>
          </AccordionItem>
        ))}
      </Accordion>
    </>
  )

  return (
    <section className={bare ? 'faq-sec' : 'pb-10 md:pb-15 faq-sec'}>
      <FAQSchema
        faqs={data.item.map((item) => ({
          question: item.title,
          answer: item.content.replaceAll(/<[a-z/][^<>]*>/gi, ''),
        }))}
      />
      {bare ? content : <Container size={'lg'}>{content}</Container>}
    </section>
  )
}
