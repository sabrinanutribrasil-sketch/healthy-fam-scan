/// <reference types="npm:@types/react@18.3.1" />

import * as React from 'npm:react@18.3.1'

import {
  Body,
  Container,
  Head,
  Heading,
  Html,
  Img,
  Preview,
  Text,
} from 'npm:@react-email/components@0.0.22'

interface ReauthenticationEmailProps {
  token: string
}

export const ReauthenticationEmail = ({ token }: ReauthenticationEmailProps) => (
  <Html lang="pt-BR" dir="ltr">
    <Head />
    <Preview>Seu código de verificação da NutriCasa</Preview>
    <Body style={main}>
      <Container style={container}>
        <Img src="https://nutricasascan.app/apple-touch-icon.png" width="56" height="56" alt="NutriCasa" style={logo} />
        <Heading style={h1}>Confirme sua identidade</Heading>
        <Text style={text}>Use o código abaixo para confirmar que é você:</Text>
        <Text style={codeStyle}>{token}</Text>
        <Text style={footer}>Este código expira em pouco tempo. Se você não pediu este código, pode ignorar este e-mail com segurança.</Text>
      </Container>
    </Body>
  </Html>
)

export default ReauthenticationEmail

const main = { backgroundColor: '#ffffff', fontFamily: "'Plus Jakarta Sans', Arial, sans-serif" }
const container = { padding: '28px 25px' }
const logo = { display: 'block', margin: '0 0 24px', borderRadius: '12px' }
const h1 = { fontFamily: "'DM Serif Display', Georgia, serif", fontSize: '28px', fontWeight: 'normal' as const, color: '#17291f', margin: '0 0 20px' }
const text = { fontSize: '15px', color: '#5c7066', lineHeight: '1.6', margin: '0 0 25px' }
const codeStyle = { fontFamily: 'Courier, monospace', fontSize: '26px', fontWeight: 'bold' as const, color: '#2d6a4f', letterSpacing: '4px', margin: '0 0 30px' }
const footer = { fontSize: '12px', color: '#5c7066', lineHeight: '1.6', margin: '30px 0 0' }
