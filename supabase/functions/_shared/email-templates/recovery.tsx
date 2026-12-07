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
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface RecoveryEmailProps {
  siteName: string
  confirmationUrl: string
}

export const RecoveryEmail = ({ siteName, confirmationUrl }: RecoveryEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head>
      <style>{darkModeCss}</style>
    </Head>
    <Preview>Crie uma nova senha para acessar o {siteName}</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="https://nutricasascan.app/apple-touch-icon.png" width="56" height="56" alt="NutriCasa" style={logo} />
        <Heading style={h1}>Vamos criar sua nova senha</Heading>
        <Text style={text}>
          Recebemos um pedido para redefinir sua senha no {siteName}. Toque no botão abaixo para escolher uma nova senha e voltar a cuidar da sua família.
        </Text>
        <Button className="dm-btn" style={button} href={confirmationUrl}>
          Criar nova senha
        </Button>
        <Text style={notice}>
          Por segurança, abra somente o e-mail mais recente que você recebeu. Links antigos ou já utilizados não funcionam.
        </Text>
        <Text style={footer}>
          Se você não pediu uma nova senha, ignore este e-mail. Sua senha atual continuará a mesma.
        </Text>
      </Container>
    </Body>
  </Html>
)

export default RecoveryEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }
const container = { padding: '28px 25px' }
const logo = { display: 'block', margin: '0 0 24px', borderRadius: '12px' }
const h1 = {
  fontFamily: "'DM Serif Display', Georgia, serif",
  fontSize: '28px',
  fontWeight: 'normal' as const,
  color: '#17291f',
  margin: '0 0 20px',
}
const text = { fontSize: '15px', color: '#5c7066', lineHeight: '1.6', margin: '0 0 25px' }
const button = {
  backgroundColor: '#2d6a4f',
  color: '#fcf9f4',
  fontSize: '15px',
  fontWeight: 'bold' as const,
  border: '1px solid #2d6a4f',
  borderRadius: '20px',
  padding: '14px 22px',
  textDecoration: 'none',
}
const notice = { fontSize: '13px', color: '#5c7066', lineHeight: '1.6', margin: '25px 0 0' }
const footer = { fontSize: '12px', color: '#5c7066', lineHeight: '1.6', margin: '24px 0 0' }
// Rendered as a text child, which React may HTML-escape: keep this CSS free of >, &, and quotes.
const darkModeCss = `
  @media (prefers-color-scheme: dark) {
    .dm-btn { background-color: #2d6a4f !important; color: #fcf9f4 !important; }
  }
  [data-ogsc] .dm-btn { background-color: #2d6a4f !important; color: #fcf9f4 !important; }
  [data-ogsb] .dm-btn { background-color: #2d6a4f !important; color: #fcf9f4 !important; }
`
