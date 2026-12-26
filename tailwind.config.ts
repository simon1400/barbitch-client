import type { Config } from 'tailwindcss'

const mainPalette = {
  accent: '#161615',
  primary: '#e71e6e',
}

const config: Config = {
  darkMode: ['class'],
  content: [
    './src/components/**/*.{js,ts,jsx,tsx,mdx}',
    './src/sections/**/*.{js,ts,jsx,tsx,mdx}',
    './src/app/**/*.{js,ts,jsx,tsx,mdx}',
    // lib/homeContent.ts skládá třídy velikosti citace recenzí (s286)
    './src/lib/**/*.{js,ts,jsx,tsx}',
    './src/src/**/*.{js,ts,jsx,tsx,mdx}',
  ],
  typography: {
    DEFAULT: {
      css: {
        fontDisplay: 'swap',
      },
    },
  },
  theme: {
    extend: {
      screens: {
        xs: '430px',
      },
      colors: {
        background: 'hsl(var(--background))',
        foreground: 'hsl(var(--foreground))',
        card: {
          DEFAULT: 'hsl(var(--card))',
          foreground: 'hsl(var(--card-foreground))',
        },
        popover: {
          DEFAULT: 'hsl(var(--popover))',
          foreground: 'hsl(var(--popover-foreground))',
        },
        secondary: {
          DEFAULT: 'hsl(var(--secondary))',
          foreground: 'hsl(var(--secondary-foreground))',
        },
        muted: {
          DEFAULT: 'hsl(var(--muted))',
          foreground: 'hsl(var(--muted-foreground))',
        },
        destructive: {
          DEFAULT: 'hsl(var(--destructive))',
          foreground: 'hsl(var(--destructive-foreground))',
        },
        border: 'hsl(var(--border))',
        input: 'hsl(var(--input))',
        ring: 'hsl(var(--ring))',
        chart: {
          '1': 'hsl(var(--chart-1))',
          '2': 'hsl(var(--chart-2))',
          '3': 'hsl(var(--chart-3))',
          '4': 'hsl(var(--chart-4))',
          '5': 'hsl(var(--chart-5))',
        },
        ...mainPalette,
      },
      fontSize: {
        xss: [
          '13px',
          {
            lineHeight: '19px',
            fontWeight: '800',
          },
        ],
        xs1: [
          '14px',
          {
            lineHeight: '24px',
            fontWeight: '500',
          },
        ],
        xs: [
          '15px',
          {
            lineHeight: '21px',
            fontWeight: '800',
          },
        ],
        sm: [
          '16px',
          {
            lineHeight: '23px',
            fontWeight: '800',
          },
        ],
        baseSm: [
          '16px',
          {
            lineHeight: '30px',
            fontWeight: '500',
          },
        ],
        book: [
          '14px',
          {
            lineHeight: '17px',
            fontWeight: '500',
          },
        ],
        resXxs: [
          '10px',
          {
            lineHeight: '13px',
            fontWeight: '800',
          },
        ],
        resXs: [
          '12px',
          {
            lineHeight: '15px',
            fontWeight: '800',
          },
        ],
        resSm: [
          '13px',
          {
            lineHeight: '24px',
            fontWeight: '800',
          },
        ],
        resMd: [
          '15px',
          {
            lineHeight: '16px',
            fontWeight: '800',
          },
        ],
        resMd1: [
          '16px',
          {
            lineHeight: '17px',
            fontWeight: '800',
          },
        ],
        resLg: [
          '20px',
          {
            lineHeight: '20px',
            fontWeight: '800',
          },
        ],
        resBig: [
          '30px',
          {
            lineHeight: '31px',
            fontWeight: '800',
          },
        ],
        resTop: [
          '35px',
          {
            lineHeight: '36px',
            fontWeight: '800',
          },
        ],
        sm11: [
          '20px',
          {
            lineHeight: '20px',
            fontWeight: '300',
          },
        ],
        baseText: [
          '20px',
          {
            lineHeight: '39px',
            fontWeight: '500',
          },
        ],
        h5: [
          '23px',
          {
            lineHeight: '24px',
            fontWeight: '800',
          },
        ],
        sm1: [
          '25px',
          {
            lineHeight: '35px',
            fontWeight: '800',
          },
        ],
        base: [
          '26px',
          {
            lineHeight: '45px',
            fontWeight: '500',
          },
        ],
        md: [
          '32px',
          {
            lineHeight: '45px',
            fontWeight: '800',
          },
        ],
        md1: [
          '34px',
          {
            lineHeight: '35px',
            fontWeight: '800',
          },
        ],
        md2: [
          '44px',
          {
            lineHeight: '37px',
            fontWeight: '800',
          },
        ],
        lg: [
          '62px',
          {
            lineHeight: '87px',
            fontWeight: '800',
          },
        ],
        xl: [
          '71px',
          {
            lineHeight: '100px',
            fontWeight: '800',
          },
        ],
        xxl: [
          '55px',
          {
            lineHeight: '56px',
            fontWeight: '800',
          },
        ],
        big: [
          '91px',
          {
            lineHeight: '93px',
            fontWeight: '800',
          },
        ],
        top: [
          '127px',
          {
            lineHeight: '115px',
            fontWeight: '800',
          },
        ],
      },
      boxShadow: {
        'default-level1': '0 4px 8px #000',
        'default-level2': '0 4px 16px #000',
        'default-level3': '0 8px 24px #000',
        'default-level4': '0 24px 40px #000',
      },
      spacing: {
        '0': '0px',
        '1': '4px',
        '2': '8px',
        '3': '12px',
        '4': '16px',
        '5': '20px',
        '6': '24px',
        '7': '28px',
        '7.5': '30px',
        '8': '32px',
        '9': '36px',
        '10': '40px',
        '11': '43px',
        '13': '50px',
        '15': '60px',
        '17': '70px',
        '18': '77px',
        '20': '85px',
        '23': '94px',
        '27': '108px',
        '33': '132px',
        '50': '200px',
        '0.5': '2px',
        '1.5': '6px',
        '2.5': '10px',
        '3.5': '13.5px',
        '4.5': '18px',
        '5.5': '22px',
        '6.5': '26px',
        '11.5': '45px',
        '13.5': '52px',
        '14.5': '56px',
        '15.2': '62px',
        '16.5': '67px',
        '17.5': '74px',
      },
      backgroundImage: {
        base: "url('/assets/background.jpg')",
        // Výstražná páska (Halloween hero a menu): desktop 22/44, mobil 16/32.
        hazard: 'repeating-linear-gradient(135deg, #161615 0 22px, #e71e6e 22px 44px)',
        'hazard-sm': 'repeating-linear-gradient(135deg, #161615 0 16px, #e71e6e 16px 32px)',
        // Růžový přechod sekcí hlavní stránky (s286).
        'bb-pink': 'linear-gradient(180deg, #ff8fb4 0%, #f4558f 55%, #ee3f83 100%)',
      },
      borderRadius: {
        default: '2px',
        'special-small': '5px',
        special: '20px',
        rounded: '100%',
        lg: 'var(--radius)',
        md: 'calc(var(--radius) - 2px)',
        sm: 'calc(var(--radius) - 4px)',
      },
      keyframes: {
        'accordion-down': {
          from: {
            height: '0',
          },
          to: {
            height: 'var(--radix-accordion-content-height)',
          },
        },
        'accordion-up': {
          // Záloha `0px`: do hydratace Radix proměnnou nenastavil a zavřené sekce
          // s `forceMount` by první 0,1 s animace měly plnou výšku → na /book
          // skok celého katalogu (CLS 0,36 na mobilu, 0,09 na desktopu; s320).
          from: {
            height: 'var(--radix-accordion-content-height, 0px)',
          },
          to: {
            height: '0',
          },
        },
        marquee: {
          from: {
            transform: 'translateX(0)',
          },
          to: {
            transform: 'translateX(-50%)',
          },
        },
        // Opačný směr pásky (sousední pásky „Proč Barbitch“ jedou proti sobě).
        'marquee-rev': {
          from: {
            transform: 'translateX(-50%)',
          },
          to: {
            transform: 'translateX(0)',
          },
        },
        // Halloween hero (lib/halloween.ts) — blikající neon, lampa,
        // kontrolka ve štítku a houpající se visačka.
        neon: {
          '0%, 18%, 22%, 25%, 53%, 57%, 100%': {
            opacity: '1',
            textShadow: '0 0 18px rgba(255,255,255,.55)',
          },
          '20%, 24%, 55%': { opacity: '.25', textShadow: 'none' },
        },
        lamp: {
          '0%, 9%, 11%, 14%, 40%, 42%, 100%': { opacity: '.42' },
          '10%, 41%': { opacity: '.8' },
          '13%': { opacity: '.6' },
          '70%': { opacity: '.5' },
        },
        bulb: {
          '0%, 100%': { opacity: '.9' },
          '8%': { opacity: '.3' },
          '9%': { opacity: '.9' },
          '31%': { opacity: '.5' },
          '32%': { opacity: '.95' },
          '60%': { opacity: '.7' },
        },
        swing: {
          '0%, 100%': { transform: 'rotate(7deg)' },
          '50%': { transform: 'rotate(4deg)' },
        },
        // Vánoční kampaň (lib/season.ts): sníh v hero, koule na ruce.
        // Vločka = sloupec na výšku hero, posun o 100 % = pád až na „zem“.
        'snow-fall': {
          '0%': { transform: 'translate3d(0, -6%, 0)' },
          '100%': { transform: 'translate3d(0, 100%, 0)' },
        },
        'snow-sway': {
          '0%': { transform: 'translateX(calc(var(--sway, 12px) * -1))' },
          '100%': { transform: 'translateX(var(--sway, 12px))' },
        },
        'snow-settle': {
          '0%': { transform: 'scaleY(0)' },
          '100%': { transform: 'scaleY(1)' },
        },
        'season-swing': {
          '0%, 100%': { transform: 'rotate(-4deg)' },
          '50%': { transform: 'rotate(4deg)' },
        },
      },
      animation: {
        'accordion-down': 'accordion-down 0.2s ease-out',
        'accordion-up': 'accordion-up 0.2s ease-out',
        marquee: 'marquee 22s linear infinite',
        'marquee-halloween': 'marquee 24s linear infinite',
        'marquee-halloween-sm': 'marquee 18s linear infinite',
        neon: 'neon 6s linear 1.5s infinite',
        lamp: 'lamp 9s steps(1, end) infinite',
        bulb: 'bulb 4s steps(1, end) infinite',
        swing: 'swing 6s ease-in-out infinite',
        'snow-fall': 'snow-fall 12s linear infinite',
        'snow-sway': 'snow-sway 4s ease-in-out infinite alternate',
        'snow-settle': 'snow-settle 16s cubic-bezier(.2, .7, .3, 1) 1.5s both',
        'season-swing': 'season-swing 4s ease-in-out infinite',
      },
    },
  },
  // eslint-disable-next-line ts/no-require-imports
  plugins: [require('tailwindcss-animate')],
}
export default config
