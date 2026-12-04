import { CONTATO_ATELIE, NOME_ATELIE } from '../../utils/config';

export function Privacidade() {
  return (
    <article className="cartao texto-longo">
      <h1>Aviso de privacidade</h1>
      <p>
        Este aviso explica como o <strong>{NOME_ATELIE}</strong> trata os dados pessoais enviados
        pelo formulário de pedidos, conforme a Lei Geral de Proteção de Dados (Lei nº 13.709/2018 —
        LGPD).
      </p>
      <h2>Quais dados coletamos</h2>
      <p>
        Somente o necessário para atender o seu pedido: nome, telefone e a descrição do que você
        precisa.
      </p>
      <h2>Para que usamos</h2>
      <p>
        Para entrar em contato, combinar medidas, prazo e valor e entregar o pedido. Não enviamos
        propaganda.
      </p>
      <h2>Com quem compartilhamos</h2>
      <p>
        Com ninguém. Os dados ficam no sistema interno do ateliê, acessado apenas pela equipe com
        login e senha.
      </p>
      <h2>Por quanto tempo guardamos</h2>
      <p>
        Enquanto o pedido estiver em andamento e pelo tempo necessário para eventuais trocas e
        ajustes.
      </p>
      <h2>Seus direitos</h2>
      <p>
        Você pode pedir a qualquer momento para ver, corrigir ou apagar seus dados.
        {CONTATO_ATELIE
          ? ` Fale com a gente: ${CONTATO_ATELIE}.`
          : ' Fale com a gente pelo contato do ateliê.'}
      </p>
    </article>
  );
}
