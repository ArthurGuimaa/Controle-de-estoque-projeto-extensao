import { useTitulo } from '../../hooks/useTitulo';
import { CONTATO_ATELIE, NOME_ATELIE } from '../../utils/config';

export function Privacidade() {
  useTitulo('Aviso de privacidade');
  return (
    <article className="cartao texto-longo">
      <h1>Aviso de privacidade</h1>
      <p>
        Este aviso explica como o <strong>{NOME_ATELIE}</strong> trata os dados pessoais enviados na
        conta de cliente e nos pedidos, conforme a Lei Geral de Proteção de Dados (Lei nº
        13.709/2018 — LGPD).
      </p>
      <h2>Quais dados coletamos</h2>
      <p>
        Somente o necessário para atender os seus pedidos: nome, e-mail, telefone e a descrição do
        que você precisa. A senha da conta é guardada de forma embaralhada (hash): nem a equipe do
        ateliê consegue vê-la.
      </p>
      <h2>Para que usamos</h2>
      <p>
        Para você entrar na sua conta e acompanhar os pedidos, e para o ateliê entrar em contato,
        combinar medidas, prazo e valor e entregar o pedido. Não enviamos propaganda.
      </p>
      <h2>Com quem compartilhamos</h2>
      <p>
        Com ninguém. Os dados ficam no sistema interno do ateliê, acessado apenas pela equipe com
        login e senha.
      </p>
      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto a sua conta existir e pelo tempo necessário para eventuais trocas e ajustes dos
        pedidos.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados e a sua conta.
        {CONTATO_ATELIE
          ? ` Fale com a gente: ${CONTATO_ATELIE}.`
          : ' Fale com a gente pelo contato do ateliê.'}
      </p>
    </article>
  );
}
