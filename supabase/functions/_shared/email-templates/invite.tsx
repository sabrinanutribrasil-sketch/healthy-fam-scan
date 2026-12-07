/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Button,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Link,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface InviteEmailProps {
  siteName: string
  siteUrl: string
  confirmationUrl: string
}

export const InviteEmail = ({ siteName, siteUrl, confirmationUrl }: InviteEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Você recebeu um convite para o {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="https://nutricasascan.app/apple-touch-icon.png" width="56" height="56" alt="NutriCasa" style={logo} />
        <Heading style={h1}>Você recebeu um convite</Heading>
        <Text style={text}>
          Você foi convidado para o <Link href={siteUrl} style={link}><strong>{siteName}</strong></Link>. Toque no botão abaixo para aceitar o convite e criar sua conta.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>Aceitar convite</Button>
        <Text style={footer}>Se você não esperava este convite, pode ignorar este e-mail com segurança.</Text>
      </Container>
    </Body>
  </Html>
)

export default InviteEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }
const container = { padding: '28px 25px' }
const logo = { display: 'block', margin: '0 0 24px', borderRadius: '12px' }
const h1 = { fontFamily: "'DM Serif Display', Georgia, serif", fontSize: '28px', fontWeight: 'normal' as const, color: '#17291f', margin: '0 0 20px' }
const text = { fontSize: '15px', color: '#5c7066', lineHeight: '1.6', margin: '0 0 25px' }
const link = { color: '#2d6a4f', textDecoration: 'underline' }
const button = { backgroundColor: '#2d6a4f', color: '#fcf9f4', fontSize: '15px', fontWeight: 'bold' as const, border: '1px solid #2d6a4f', borderRadius: '20px', padding: '14px 22px', textDecoration: 'none' }
const footer = { fontSize: '12px', color: '#5c7066', lineHeight: '1.6', margin: '30px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #2d6a4f !important; color: #fcf9f4 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #2d6a4f !important; color: #fcf9f4 !important; }
  [data-ogsb] .dm-btn { background-color: #2d6a4f !important; color: #fcf9f4 !important; }
`
