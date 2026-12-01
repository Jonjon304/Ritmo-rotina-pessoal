# Ritmo — rotina com XP

Aplicativo de rotina semanal feito com HTML, CSS e JavaScript. Os dados ficam no localStorage do navegador, sem servidor de aplicação e sem banco de dados externo.

## Arquivos

- `index.html`: estrutura da página e formulários.
- `style.css`: layout responsivo e temas claro/escuro.
- `app.js`: núcleo do app — dados, tarefas, repetição, conclusões, XP, formulários, configurações e backup.
- `hoje.js`: tela Hoje (resumo do dia, alertas, agenda, próximos prazos) e o botão "+" de adicionar rápido.
- `progresso.js`: tela Progresso (XP, sequência, estatísticas e recompensas).
- `projetos.js`: módulo de projetos (etapas, checklist, tempo, notas e links).
- `estudio.js`: cronograma do estúdio (um instrumento por semana) e registro de prática.
- `aulas.js`: plano de aulas padrão de cada instrumento (só dados, fácil de editar).
- `sw.js`, `manifest.webmanifest` e `icon.svg`: uso offline e instalação como aplicativo.

Os scripts são carregados nesta ordem no `index.html`: `aulas.js`, `estudio.js`, `projetos.js`, `hoje.js`, `progresso.js` e `app.js`. A ordem importa: o `app.js` usa funções definidas nos outros arquivos.

## Navegação

- **Hoje**: saudação, cartões de resumo (progresso, sequência, XP e instrumento da semana), alertas, agenda do dia por período e próximos prazos.
- **Projetos**, **Estúdio** e **Progresso** (XP, estatísticas e recompensas). As configurações ficam no ícone de engrenagem.
- No celular, o menu fica fixo embaixo da tela e o botão **+** adiciona tarefa, item de projeto, prática ou projeto de qualquer tela. Os formulários sobem de baixo da tela.
- Cores com significado: verde = concluído, laranja = hoje/atenção, vermelho = atrasado, roxo = XP e recompensas, azul = informação.
- Em **Configurações > Perfil**, informe seu nome para a saudação da tela Hoje.

## Módulos opcionais

Em **Configurações > Módulos**, ligue ou desligue o **Estúdio** e os **Projetos**.

- Desligar **esconde** o módulo: ele sai do menu, da tela Hoje, do botão **+** e da tela Progresso. Nada é apagado, e os dados continuam no backup.
- O XP e a sequência já conquistados continuam valendo.
- Sem Projetos, o Estúdio também esconde o **Repertório**, que depende das músicas dos projetos.

## Instrumentos

Em **Configurações > Instrumentos** você adiciona, renomeia, muda a cor ou remove instrumentos. Eles são usados no Estúdio e nas partes das músicas.

- O app vem com Bateria, Baixo, Violão, Guitarra, Teclado e Voz. Todos podem ser editados.
- **Cor**: escolha uma das 12 cores da paleta ou uma cor livre (**+**). O app ajusta o tom em cada tema para o nome continuar legível: contraste de pelo menos 4,5:1 no tema claro e 6:1 no escuro.
- **Instrumento novo** começa com o plano de aulas vazio. No Estúdio, use **Usar modelo genérico** para começar com 6 aulas que servem para qualquer instrumento.
- **Remover** pede confirmação e só arquiva: o instrumento sai do ciclo e das escolhas, mas o histórico de prática, o plano de aulas e as partes das músicas continuam guardados. Para usá-lo de novo, abra **Removidos** e toque em **Restaurar**.
- Adicionar, remover ou restaurar instrumentos do ciclo recalcula o cronograma das próximas semanas.

## Projetos

Para qualquer coisa que você queira levar adiante: tirar uma música, um projeto de programação, um estudo, um projeto pessoal ou outro.

- Cada projeto tem **tipo** (Música, Programação, Estudo, Pessoal, Outro), **status** (Ideia, Planejado, Em andamento, Pausado, Concluído), **prioridade**, datas de início e prazo e uma descrição.
- Ao criar, você pode usar as **etapas sugeridas** do tipo. Exemplo de música: Preparação → Partes dos instrumentos → Ensaio → Pronto para tocar. Tudo pode ser editado depois.
- Cada etapa tem um **checklist**. Digite no campo “Adicionar item” e pressione Enter para adicionar vários itens seguidos. O progresso do projeto é calculado sozinho.
- **Cada item concluído vale 20 XP**, uma vez. Reabrir um item devolve os 20 XP, a menos que eles já tenham sido gastos.
- Itens **com data** aparecem na **Minha rotina** no dia marcado. Se atrasarem, também aparecem hoje, marcados como atrasados. Projetos pausados ou concluídos não colocam itens pendentes na rotina.
- **Tempo investido**: registre sessões de trabalho (data, minutos e o que fez) e veja o total de horas.
- **Notas** (salvas ao sair do campo) e **links** (somente endereços `http://` ou `https://`).
- Projetos criados com os tipos antigos "Sistema" e "Construção" viram "Programação" e "Outro".
- Concluir o primeiro item muda o projeto de Ideia/Planejado para Em andamento. Quando todos os itens terminam, o app sugere marcar o projeto como concluído.

### Ficha da música

Projetos do tipo **Música** ganham um painel para tirar uma música existente:

- **Artista/versão, tom, BPM, compasso e estrutura** (ex.: Intro – Estrofe – Refrão – Ponte – Final).
- **Cifra** em fonte monoespaçada: os espaços são mantidos, então os acordes ficam em cima da sílaba certa. Cole do jeito que vem dos sites de cifra.
- **Transposição** com os botões −½ e +½. A cifra original fica guardada e o app só calcula a versão no novo tom, então voltar ao original é sempre exato. Se você editar a cifra transposta, ela passa a ser a nova original.
- Uma aba para **cada instrumento** (bateria, baixo, violão, guitarra, teclado e voz) com o que ele faz na música: levada, linha, riffs, timbres, entradas.

## Estúdio

Um cronograma de estudo com **um instrumento por semana**, em ciclo (por padrão: Bateria → Baixo → Violão → Guitarra → Teclado → Voz; os instrumentos são personalizáveis em Configurações).

1. Abra **Estúdio > Montar cronograma**.
2. Escolha os dias de prática, o período, o horário, a duração e a semana de início.
3. Ajuste a ordem do ciclo ou desmarque instrumentos que não quer estudar agora.

Como funciona:

- A semana vai de **segunda a domingo**. Em cada dia de prática, a aula aparece na **Minha rotina** e vale **20 XP**.
- Ao concluir, você registra o **instrumento**, a **aula**, os **minutos**, o **BPM** (opcional) e **observações**.
- A aula do dia é sempre a **próxima aula não concluída** do plano daquele instrumento. Se quiser repetir uma aula difícil, desmarque “Marcar a aula como concluída” ao registrar.
- **Trocar instrumento** muda só aquela semana. O ciclo segue normalmente nas próximas.
- **Pular semana** pausa o ciclo: nenhuma aula aparece, e na semana seguinte o ciclo continua de onde parou.
- O **plano de aulas** dos instrumentos padrão começa com 12 aulas (Fundamentos, Técnica e Musicalidade). Você pode editar, reordenar, adicionar, excluir ou restaurar o plano padrão. Instrumentos criados por você começam vazios ou com o modelo genérico.
- **Prática extra**: registra um estudo fora do cronograma. Entra no histórico, mas não soma XP.
- **Repertório da semana**: mostra a parte do instrumento da semana em cada música dos projetos ativos. Na semana de baixo, por exemplo, aparece a linha de baixo de cada música, e um toque abre a ficha da música.
- O **histórico** mostra o tempo total, o número de sessões e o último BPM por instrumento, inclusive dos instrumentos removidos.
- Mudar a ordem do ciclo ou a data de início recalcula o cronograma. O histórico de prática não muda.

Todos os arquivos precisam ficar na mesma pasta. Este pacote contém a versão enxuta do layout, com o seletor de arquivo oculto corrigido.

## Publicar no GitHub Pages

1. Crie um repositório público no GitHub, por exemplo `ritmo`. No GitHub Free, essa é a opção para usar o Pages.
2. Extraia o ZIP no seu computador.
3. No repositório, use **Add file > Upload files** e envie os arquivos extraídos. Não envie apenas o ZIP.
4. Deixe `index.html`, `style.css`, `app.js` e os demais arquivos diretamente na raiz do repositório, sem uma pasta intermediária. O README pode ficar junto.
5. Confirme o envio com **Commit changes** na branch `main`.
6. Abra **Settings > Pages**.
7. Em **Build and deployment > Source**, selecione **Deploy from a branch**.
8. Selecione a branch **main** e a pasta **/ (root)**. Clique em **Save**.
9. Aguarde a publicação e abra o endereço exibido pelo GitHub. Acompanhe o processo pela aba **Actions** se necessário.

O endereço normalmente terá o formato `https://SEU-USUARIO.github.io/ritmo/`. Use o endereço que o GitHub fornecer.

Não é necessário instalar Node.js, executar npm ou configurar um backend para publicar este projeto.

## Levar sua rotina atual para o novo endereço

Novas instalações começam sem tarefas ou recompensas. O pacote não contém as tarefas e os pontos que você cadastrou no seu navegador; os dados já salvos não são apagados pela atualização.

1. No site atual, abra **Configurações > Exportar backup**.
2. Guarde o arquivo JSON no computador ou envie-o ao dispositivo que você usará.
3. Abra o site já publicado no GitHub Pages.
4. Entre em **Configurações > Importar backup**, selecione o JSON e confira o resumo.
5. Confirme a importação. Ela substitui os dados presentes naquele navegador.

Não envie seu backup pessoal ao repositório. Importe-o dentro do aplicativo.

## Como os dados funcionam

- Tarefas, aulas do estúdio e itens de projeto ficam todos na lista `completions`. Aulas usam o identificador `studio` e itens de projeto usam `p:<id do item>`. Por isso, todos contam para o XP e para a sequência.
- Backups antigos (sem projetos ou estúdio) continuam podendo ser importados. O estúdio começa com o plano de aulas padrão.
- Os instrumentos ficam em `studio.instruments` (`{ id, name, color, archived? }`). Backups da V1 (sem essa lista) recebem os 6 instrumentos padrão com os mesmos ids (`bateria`, `baixo`, `violao`, `guitarra`, `teclado`, `voz`), então ordem do ciclo, trocas de semana, planos, histórico e partes das músicas continuam ligados ao instrumento certo. Instrumentos novos recebem um id `i-xxxxxx` que não muda ao renomear.
- Os módulos ficam em `modules` (`{ studio, projects }`); se faltar, os dois começam ligados.
- Cada tarefa concluída soma 20 XP, uma vez por ocorrência. Ela pode ser concluída no próprio dia ou no dia seguinte; depois disso, o prazo expira.
- O calendário mostra ontem, hoje e os próximos sete dias. Conclusões antigas e XP já conquistado permanecem salvos.
- Clicou por engano? Clique de novo na tarefa concluída para desfazer (−20 XP), dentro do mesmo prazo de conclusão. Não é possível desfazer se esse XP já foi gasto em uma recompensa.
- A **sequência** mostra quantos dias seguidos você concluiu pelo menos uma tarefa. Se hoje ainda não houve conclusão, ela conta até ontem.
- Cada recompensa resgatada desconta 1.000 XP.
- Cada tarefa tem uma repetição: **não repetir** (aparece só na data escolhida), **toda semana** (no dia da semana escolhido) ou **todos os dias**. Tarefas repetidas aparecem a partir do dia em que foram criadas.
- Tarefas criadas em versões antigas sem repetição diária viram tarefas de data única (a data da última conclusão ou a próxima ocorrência). Para repeti-las toda semana, edite a tarefa e escolha **Toda semana**.
- A lista de cada dia usa o cadastro atual: editar ou excluir uma tarefa também pode alterar sua visualização em ontem. O XP já conquistado permanece.
- Evite alterar a rotina ao mesmo tempo em várias abas, pois alterações simultâneas podem se sobrescrever.
- O período é escolhido no cadastro e não depende do horário.
- Tema e dados permanecem no navegador após fechar a página. Na primeira visita, o tema segue o modo claro/escuro do sistema.
- Depois da primeira visita, o app abre mesmo sem internet. No celular, use **Adicionar à tela inicial** para instalá-lo como aplicativo.
- A hospedagem no GitHub Pages não sincroniza dados entre dispositivos. Use o backup para transferir.
- Limpar o armazenamento do navegador pode remover seus dados.
- A página publicada no Pages será pública. Os registros criados em uso ficam no navegador e não são enviados pelo código para o GitHub.
- As fontes visuais são carregadas do Google Fonts. Sem acesso a elas, o aplicativo usa a fonte padrão disponível.

## Testar no computador

Você pode usar a extensão Live Server do VS Code. Se já tiver Python 3 instalado, outra opção é abrir o terminal na pasta dos arquivos e executar:

```bash
python3 -m http.server 8000
```

Depois acesse `http://localhost:8000`. Encerre com `Ctrl+C`.

Prefira testar por HTTP, pois o comportamento de localStorage ao abrir diretamente um arquivo `file://` varia entre navegadores. O endereço local e o endereço publicado também têm armazenamentos separados.
## Documentação

- GitHub Pages: https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages
- Configurar publicação: https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site
- localStorage: https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage
