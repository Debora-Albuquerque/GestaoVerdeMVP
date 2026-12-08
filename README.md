# Gestão Verde

Aplicação web para apoiar o monitoramento de hortas e propriedades agrícolas, com foco em produtores de hortaliças do Alto Tietê e de Mogi das Cruzes (SP). O MVP reúne registros de campo, acompanhamento de ocorrências e informações de clima em um painel.

## O que a aplicação oferece

- **Acesso direto:** sem cadastro ou login; o painel abre imediatamente.
- **Microáreas:** consulta e cadastro de canteiros ou setores, com cultura, localização e situação. Uma conta nova recebe quatro microáreas de exemplo.
- **Relatos de campo:** formulário guiado para registrar praga ou doença, intensidade, manejo atual e eficiência. É possível ditar as respostas usando o reconhecimento de voz do navegador, quando disponível.
- **Áudios:** gravações e transcrições ficam salvas localmente no navegador e podem ser reproduzidas ou apagadas na aba Áudios.
- **Análise do relato:** classificação local por palavras-chave e sugestões de manejo, sem envio do relato a serviços de IA.
- **Prioridades:** painel de ocorrências abertas ordenadas por gravidade, com opção para marcá-las como resolvidas.
- **Clima e risco fitossanitário:** previsão para a localização escolhida, com opção de usar o GPS do dispositivo. Os dados meteorológicos vêm da API Open-Meteo.
- **Histórico e sazonalidade:** resumo de ocorrências por período, cultura e categoria, com exportação do histórico em CSV.

As classificações e recomendações servem como apoio ao monitoramento; não substituem a avaliação de um profissional agrônomo.

## Tecnologias

- React, TypeScript, Vite e Tailwind CSS
- `localStorage` e IndexedDB do navegador para persistência local
- Express para servir a aplicação
- Open-Meteo para previsão do tempo

## Executar localmente

Pré-requisito: [Bun](https://bun.sh/).

```bash
bun install
bun run dev
```

Abra <http://localhost:3000>. O comando inicia o servidor Express com o Vite em modo de desenvolvimento.

### Armazenamento e privacidade

Microáreas e relatos são guardados no `localStorage`; os áudios são guardados no IndexedDB do navegador. O aplicativo não os envia ao Firestore nem a um serviço de IA. O armazenamento local não é criptografado: qualquer pessoa com acesso ao mesmo perfil do navegador pode consultar ou apagar os dados. Limpar os dados do site também os remove. Use apenas em dispositivos confiáveis e não registre informações sensíveis.

A previsão meteorológica usa a API Open-Meteo e recebe as coordenadas consultadas. O reconhecimento de voz depende do suporte do navegador e pode processar áudio fora do dispositivo; embora o áudio gravado e a transcrição sejam salvos localmente pelo aplicativo, a transcrição pelo navegador pode envolver serviços externos.

O aplicativo não precisa de chaves de API nem de arquivo `.env`. Arquivos `.env*` permanecem ignorados pelo Git.

## Verificações

```bash
bun run lint
bun run build
```

Para gerar localmente o build com o caminho-base do GitHub Pages:

```bash
bun run build --mode github-pages
```

## GitHub Pages

O workflow [deploy-pages.yml](./.github/workflows/deploy-pages.yml) executa lint e build e publica o site após um push para `main`; também pode ser iniciado manualmente pelo GitHub Actions. Na primeira publicação, configure **Settings → Pages → Build and deployment → Source → GitHub Actions**.

O GitHub Pages hospeda somente os arquivos estáticos. Os dados do aplicativo ficam no navegador do usuário; não há autenticação, Firestore ou rota de análise remota. A previsão continua dependendo da API Open-Meteo.
