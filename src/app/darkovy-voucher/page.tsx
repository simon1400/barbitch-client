import type { Metadata } from 'next'

import { Breadcrumbs } from 'components/Breadcrumbs'
import { DynamicContent } from 'components/DynamicContent'
import { VoucherHero } from 'components/vouchers/VoucherHero'
import { getContact, getContactExtras } from 'fetch/contact'
import { getVoucherMeta } from 'fetch/getMeta'
import { getVoucher } from 'fetch/voucher'
import { getVoucherCatalog } from 'fetch/voucherCatalog'
import { stripHtml } from 'lib/homeContent'
import { BRAND, brandTitle, cmsTitle, ogImages } from 'lib/seo'
import { PACKETA_ENABLED } from 'lib/vouchers'
import { ProductSchema } from 'schemasOrg/product'

import { FirmBanner } from './components/FirmBanner'
import { VoucherOrder } from './components/VoucherOrder'

export const revalidate = 3600

export async function generateMetadata(): Promise<Metadata> {
  const data = await getVoucherMeta()

  const { title, metaData } = data

  return {
    title: cmsTitle(metaData?.title || title || 'Dárkový voucher do beauty salonu Brno'),
    description: metaData?.description,
    openGraph: {
      title: brandTitle(metaData.title || title),
      description: metaData.description || '',
      siteName: BRAND,
      locale: 'cs_CZ',
      images: ogImages(metaData.image?.url, 'Dárkový voucher Bar.Bitch Brno'),
      url: `https://barbitch.cz/darkovy-voucher`,
      type: 'website',
    },
    twitter: {
      card: 'summary_large_image',
      title: brandTitle(metaData.title || title),
      description: metaData.description || '',
      images: ogImages(metaData.image?.url, 'Dárkový voucher Bar.Bitch Brno'),
    },
    alternates: {
      canonical: `https://barbitch.cz/darkovy-voucher`,
    },
  }
}

/** HTML z CKEditoru („<p>Křenová 294/16,<br>Brno</p>“) → jeden řádek textu. */
const htmlToLine = (html?: string) => stripHtml(String(html ?? '')).replaceAll(' ,', ',')

const Voucher = async () => {
  const [data, items, contact, extras] = await Promise.all([
    getVoucher(),
    getVoucherCatalog(),
    getContact(),
    getContactExtras(),
  ])
  // s329: vyzvednutí tištěného voucheru — adresa a otevírací doba z CMS (HTML z CKEditoru → text)
  const salon = {
    address: htmlToLine(contact.address),
    hours: extras.openHoursShort?.trim() || htmlToLine(contact.openHours),
  }
  const prices = items.map((i) => i.price)

  return (
    <main>
      <ProductSchema
        name={'Dárkový voucher Bar.Bitch'}
        description={
          'Dárkový voucher do salonu Bar.Bitch v Brně — na konkrétní službu nebo na částku. Ideální dárek pro vaše blízké.'
        }
        url={'https://barbitch.cz/darkovy-voucher'}
        lowPrice={Math.min(...prices)}
        highPrice={Math.max(...prices)}
        offerCount={items.length}
      />
      <VoucherHero
        variant={'pair'}
        kicker={'You rock baby!'}
        title={data.title || 'Dárkový voucher'}
        perex={
          PACKETA_ENABLED
            ? 'Na konkrétní službu nebo na částku. E-mailem hned po zaplacení, nebo vytištěný na růžovém papíře – osobně, poštou či do Z-BOXu.'
            : 'Na konkrétní službu nebo na částku. E-mailem hned po zaplacení, nebo vytištěný na růžovém papíře – osobně nebo poštou.'
        }
        cta={{ text: 'Vybrat voucher', href: '#vouchery' }}
      />
      <Breadcrumbs
        items={[
          { name: 'Hlavní strana', url: 'https://barbitch.cz' },
          { name: 'Dárkové vouchery', url: 'https://barbitch.cz/darkovy-voucher' },
        ]}
        next={{ prefix: 'Pro firmy:', label: 'Firemní vouchery', url: '/firemni-vouchery' }}
      />
      <VoucherOrder items={items} salon={salon} />
      <FirmBanner />
      <DynamicContent data={data.dynamicContent} />
    </main>
  )
}

export default Voucher
