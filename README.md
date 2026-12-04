# Mala de Viagem P&F

App de lista de mala da família, feito como PWA: instala no celular, abre em tela cheia, funciona sem internet e sincroniza entre os celulares pelo Firebase.

- Quantidades calculadas pelos dias de viagem (e ajustáveis tocando no número)
- Filtros: Praia / piscina, Frio, Avião, Carro, Internacional e Máquina de lavar
- Checklist em duas etapas (Separado → Na mala), tarefas de casa, lista de compras

## Onde ficam as listas

As listas **não estão neste repositório**. Elas ficam no Firebase (Firestore), protegidas por login: só os e-mails liberados nas regras conseguem ler ou alterar. O site público é só o app vazio. No celular, a lista fica guardada para funcionar sem internet.

| Arquivo | Para que serve |
|---|---|
| `config.js` | Configuração do Firebase (passo 1). |
| `firestore.rules` | Regras que liberam só os e-mails da família (passo 1). |
| `app.js`, `index.html` | O app. |
| `sw.js`, `manifest.webmanifest`, `icons/` | O que faz virar app instalável e funcionar offline. |

## Passo 1: criar a nuvem protegida no Firebase (uns 15 minutos, grátis)

1. Entre em https://console.firebase.google.com com sua conta Google e clique em **Criar um projeto**. Nome: `mala-da-familia`. Pode desligar o Google Analytics. Clique em **Criar projeto**.
2. No menu da esquerda, abra **Criação › Authentication** e clique em **Vamos começar**. Escolha **E-mail/senha**, ligue a primeira chave (**Ativar**) e **Salvar**.
3. Ainda em Authentication, abra a aba **Usuários** e clique em **Adicionar usuário**. Cadastre o seu e-mail com uma senha. Repita para o e-mail da outra pessoa.
4. No menu, abra **Criação › Firestore Database** e clique em **Criar banco de dados**. Local: `southamerica-east1 (São Paulo)`. Escolha **Iniciar no modo de produção** e **Criar**.
5. No Firestore, abra a aba **Regras** e apague o que estiver lá. Cole o conteúdo do arquivo `firestore.rules`, **troque os dois e-mails de exemplo pelos e-mails do passo 3** e clique em **Publicar**.
6. Clique na engrenagem ao lado de **Visão geral do projeto › Configurações do projeto**. Em **Seus apps**, clique no ícone **</>** (Web), dê o nome `Mala` e clique em **Registrar app** (não precisa marcar Hosting).
7. Vai aparecer um bloco `const firebaseConfig = { apiKey: ..., authDomain: ..., ... }`. Copie a parte entre chaves e mande para o Claude, ou cole em `config.js` no lugar do `null`:

```js
export const firebaseConfig = { apiKey: "...", authDomain: "...", projectId: "...", storageBucket: "...", messagingSenderId: "...", appId: "..." };
```

Esses dados não são senha: qualquer site Firebase os mostra. Quem protege a lista é o login com as regras do passo 5.

## Passo 2: publicar o site (GitHub Pages, grátis)

1. No repositório no GitHub, abra **Settings › General**, desça até **Danger Zone › Change repository visibility** e mude para **Public**. (O GitHub Pages grátis só funciona em repositório público.)
2. Abra **Settings › Pages**. Em **Source**, escolha **Deploy from a branch**, branch **main**, pasta **/ (root)** e **Save**.
3. Em um ou dois minutos o app fica em `https://inwestorpl.github.io/mala-da-familia/`.

## Passo 3: instalar nos celulares

- **iPhone:** abra o link no **Safari**, toque em **Compartilhar** e depois em **Adicionar à Tela de Início**.
- **Android:** abra o link no **Chrome**, toque nos três pontinhos e em **Instalar app** (ou **Adicionar à tela inicial**).

Na primeira vez, entre com o seu e-mail e senha. Depois desça até **Sincronização**, toque em **Importar listas (.json)** e escolha o arquivo `listas-privadas.json` que o Claude te mandou. As listas sobem para a nuvem. Depois disso, **apague esse arquivo** do celular.

No outro celular, é só instalar o app e entrar com o outro e-mail e senha. As listas e as marcações aparecem sozinhas.

Para mudar itens depois, use **Editar listas**, também em Sincronização.

## Atualizar o app

Depois de mudar qualquer arquivo, aumente a versão em `sw.js` (`mala-v1` → `mala-v2`) para os celulares baixarem a versão nova. O app atualiza sozinho na segunda vez que for aberto.

Nunca coloque o arquivo de listas neste repositório: ele é público.
