'use strict';

// Plano de aulas padrão do estúdio.
// Cada instrumento tem 12 aulas em três módulos. Uma aula pode levar mais
// de uma sessão: ela só sai da fila quando você marca como concluída.
// Este arquivo só contém dados; o plano pode ser editado dentro do app.
// m = módulo, t = título, g = objetivo/exercício.
const LESSON_PLANS = {
  bateria: [
    { m: 'Fundamentos', t: 'Postura, banco e pegada', g: 'Ajuste a altura do banco (coxas levemente inclinadas para baixo) e use a pegada americana. 10 min de toques simples (D E D E) na caixa a 60 BPM, contando 1-2-3-4.' },
    { m: 'Fundamentos', t: 'Toques simples e duplos', g: 'Single stroke (D E D E) e double stroke (D D E E) a 60–80 BPM. Foque em volume e altura iguais nas duas mãos.' },
    { m: 'Fundamentos', t: 'Leitura: semínimas, colcheias e semicolcheias', g: 'Toque cada figura na caixa com metrônomo a 70 BPM, contando em voz alta ("1 e 2 e" / "1 e e a").' },
    { m: 'Fundamentos', t: 'Primeiro groove de rock', g: 'Chimbal em colcheias, bumbo no 1 e no 3, caixa no 2 e no 4. Comece a 60 BPM e suba de 5 em 5 até 90 sem perder a firmeza.' },
    { m: 'Técnica', t: 'Paradiddle', g: 'Rudimento D E D D – E D E E na caixa a 60 BPM. Depois leve a mão direita para o chimbal e a esquerda para a caixa.' },
    { m: 'Técnica', t: 'Variações de bumbo', g: 'Mantenha chimbal e caixa e mude o bumbo (1, 1e, 3, 3e, 4e). Crie 4 variações e toque cada uma por 2 minutos.' },
    { m: 'Técnica', t: 'Viradas de um tempo', g: 'Viradas curtas em semicolcheias (caixa e toms) no tempo 4, voltando ao groove no 1 sem acelerar.' },
    { m: 'Técnica', t: 'Chimbal aberto e pedal', g: 'Abra o chimbal no "e" do 4. Depois toque o chimbal com o pé no 2 e no 4 enquanto conduz no prato.' },
    { m: 'Musicalidade', t: 'Groove de balada e 6/8', g: 'Balada lenta (60–70 BPM) e levada em 6/8. Use aro na estrofe e caixa no refrão para criar dinâmica.' },
    { m: 'Musicalidade', t: 'Dinâmica e condução no prato', g: 'Toque o mesmo groove em piano, médio e forte. Troque o chimbal pelo prato de condução no refrão.' },
    { m: 'Musicalidade', t: 'Tocar junto da música', g: 'Escolha uma música do repertório e toque junto do áudio do início ao fim, marcando estrofe, refrão e viradas.' },
    { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave 2 minutos tocando com metrônomo. Ouça e anote onde acelerou ou atrasou. Defina o foco do próximo ciclo.' }
  ],

  baixo: [
    { m: 'Fundamentos', t: 'Aquecimento e mão direita', g: 'Alternância indicador/médio em cordas soltas a 80 BPM, abafando as cordas que não estão tocando. Som limpo e uniforme.' },
    { m: 'Fundamentos', t: 'Escala maior em duas oitavas', g: 'Escala maior em C, G e F com um dedo por casa. Colcheias de 70 a 90 BPM, subindo e descendo.' },
    { m: 'Fundamentos', t: 'Arpejos de tríades nos 12 tons', g: 'Arpejos maior e menor (1-3-5-8), subindo meio tom a cada repetição até completar os 12 tons.' },
    { m: 'Fundamentos', t: 'Fundamental e quinta no groove', g: 'Progressão C–G–Am–F usando fundamental e quinta, travando o ataque no bumbo de um loop ou metrônomo.' },
    { m: 'Técnica', t: 'Notas mortas (ghost notes)', g: 'Insira notas abafadas entre as notas do groove para dar suingue. Pratique a 70 BPM, depois a 90.' },
    { m: 'Técnica', t: 'Arpejos com sétima', g: 'Maj7, m7 e 7 em C, F e G. Diga o nome do acorde em voz alta enquanto toca.' },
    { m: 'Técnica', t: 'Walking bass', g: 'Blues em F com uma nota por tempo: fundamental no tempo 1 e nota cromática de aproximação no tempo 4.' },
    { m: 'Técnica', t: 'Introdução ao slap', g: 'Polegar (thumb) nas cordas E e A e pop nas cordas D e G, em oitavas, a 60 BPM. Controle o volume antes da velocidade.' },
    { m: 'Musicalidade', t: 'Criar linha a partir da cifra', g: 'Pegue uma cifra do repertório da igreja e monte uma linha: estrofe simples, refrão com mais movimento.' },
    { m: 'Musicalidade', t: 'Groove com bateria', g: 'Toque junto de loops de rock, balada e 6/8. O objetivo é soar como uma só peça com o bumbo.' },
    { m: 'Musicalidade', t: 'Transcrição de ouvido', g: 'Tire de ouvido 8 compassos de uma linha de baixo que você gosta e escreva em tablatura.' },
    { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave uma música inteira. Ouça timing, duração das notas e dinâmica. Anote o foco do próximo ciclo.' }
  ],

  violao: [
    { m: 'Fundamentos', t: 'Postura, afinação e cordas', g: 'Afine com um afinador (E A D G B E). Postura sentado, polegar da mão esquerda atrás do braço, ombros relaxados.' },
    { m: 'Fundamentos', t: 'Primeiros acordes: Em, Am, D, G e C', g: 'Monte cada acorde e toque corda por corda para conferir se todas soam. Troque entre pares de acordes por 1 minuto.' },
    { m: 'Fundamentos', t: 'Trocas de acorde com metrônomo', g: 'G–C–D–Em com 4 batidas por acorde a 60 BPM. Quando ficar limpo, passe para 2 batidas por acorde.' },
    { m: 'Fundamentos', t: 'Batida básica', g: 'Batida baixo, baixo, cima, cima, baixo, cima em colcheias. Aplique na progressão G–D–Em–C.' },
    { m: 'Técnica', t: 'Pestana: F e Bm', g: 'Monte a pestana na casa 1 e na casa 2, toque corda por corda e solte. Faça pausas para não forçar o pulso.' },
    { m: 'Técnica', t: 'Dedilhado padrão', g: 'Polegar no baixo (P) e dedos i, m, a nas cordas agudas. Padrão P-i-m-a em C, Am, F e G.' },
    { m: 'Técnica', t: 'Batidas de balada e 6/8', g: 'As duas batidas mais comuns no louvor. Toque cada uma por 3 minutos com metrônomo, sem parar nas trocas.' },
    { m: 'Técnica', t: 'Campo harmônico maior', g: 'Acordes de G maior: G, Am, Bm, C, D, Em, F#m(b5). Entenda os graus e toque I–V–vi–IV e ii–V–I.' },
    { m: 'Musicalidade', t: 'Tocar e cantar', g: 'Toque uma música simples cantando a melodia, mesmo baixinho. Mantenha a batida sem parar nas trocas.' },
    { m: 'Musicalidade', t: 'Capotraste e transposição', g: 'Use o capotraste para tocar a mesma música em outro tom sem mudar os desenhos dos acordes.' },
    { m: 'Musicalidade', t: 'Introdução dedilhada', g: 'Aprenda a introdução ou um riff dedilhado de uma música do repertório, frase por frase.' },
    { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave uma música completa. Ouça a limpeza dos acordes e a regularidade da batida.' }
  ],

  guitarra: [
    { m: 'Fundamentos', t: 'Palhetada alternada e timbre limpo', g: 'Palhetada para baixo e para cima em cordas soltas a 80 BPM. Timbre limpo e volume moderado.' },
    { m: 'Fundamentos', t: 'Exercício cromático 1-2-3-4', g: 'Dedos 1 a 4 em cada corda, subindo e descendo, com palhetada alternada de 60 a 80 BPM.' },
    { m: 'Fundamentos', t: 'Power chords e palm mute', g: 'Acordes de quinta nas cordas E e A (E5, A5, G5, C5). Abafe com a palma da mão em colcheias.' },
    { m: 'Fundamentos', t: 'Pentatônica menor: desenho 1', g: 'Lá menor pentatônica na casa 5. Suba e desça a 70 BPM e depois crie frases curtas de 4 notas.' },
    { m: 'Técnica', t: 'Bends, ligados e vibrato', g: 'Hammer-on, pull-off, bend de um tom (confira a afinação!) e vibrato dentro da pentatônica.' },
    { m: 'Técnica', t: 'Pentatônica: desenhos 2 e 3', g: 'Conecte os desenhos da pentatônica de Lá menor e percorra o braço sem parar.' },
    { m: 'Técnica', t: 'Tríades nas cordas agudas', g: 'Tríades maiores e menores nas cordas G, B e E para fazer camadas e frases na banda.' },
    { m: 'Técnica', t: 'Drive, delay e reverb', g: 'Monte 3 timbres: limpo, base com drive e solo com delay. Toque a mesma frase nos três.' },
    { m: 'Musicalidade', t: 'Base de louvor com dinâmica', g: 'Arpejos com delay na estrofe e acordes cheios no refrão, sempre no tom e no tempo da música.' },
    { m: 'Musicalidade', t: 'Improviso sobre backing track', g: 'Improvise com a pentatônica sobre um backing track em Lá menor. Pense em pergunta e resposta.' },
    { m: 'Musicalidade', t: 'Aprender um riff ou solo', g: 'Aprenda um riff ou solo curto frase por frase, com o metrônomo mais lento, e vá acelerando.' },
    { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave a base e um pequeno solo. Avalie o timing, a afinação dos bends e os ruídos.' }
  ],

  teclado: [
    { m: 'Fundamentos', t: 'Postura, dedos e notas', g: 'Encontre o Dó em todas as oitavas. Dedos numerados de 1 (polegar) a 5. Mão direita de Dó a Sol, um dedo por tecla.' },
    { m: 'Fundamentos', t: 'Escala de Dó maior', g: 'Escala de C com passagem do polegar, primeiro com a mão direita e depois com a esquerda, a 60 BPM.' },
    { m: 'Fundamentos', t: 'Tríades maiores e menores', g: 'C, F, G, Am, Dm e Em em posição fundamental com a mão direita. Diga o nome de cada nota.' },
    { m: 'Fundamentos', t: 'Acompanhamento simples', g: 'Mão esquerda com a fundamental em notas longas, mão direita com tríades em C–G–Am–F.' },
    { m: 'Técnica', t: 'Inversões de acordes', g: 'C, F e G nas três posições. Encadeie os acordes movendo os dedos o mínimo possível.' },
    { m: 'Técnica', t: 'Acordes add9 e sus', g: 'Acordes add9, sus2 e sus4 na mão direita para um som mais aberto, comum no louvor.' },
    { m: 'Técnica', t: 'Ritmo na mão esquerda', g: 'Padrões em oitavas, fundamental e quinta, e colcheias sincronizadas com o metrônomo.' },
    { m: 'Técnica', t: 'Timbres: piano, pad e strings', g: 'Monte um pad para a estrofe e um piano para o refrão. Treine a troca sem buracos no som.' },
    { m: 'Musicalidade', t: 'Campo harmônico e cifras', g: 'Campos harmônicos de C e G. Leia uma cifra e toque usando as inversões mais próximas.' },
    { m: 'Musicalidade', t: 'Arpejos e dinâmica', g: 'Arpeje os acordes (1-5-8-10) na estrofe e toque em bloco no refrão.' },
    { m: 'Musicalidade', t: 'Música completa', g: 'Toque uma música do repertório do início ao fim, sem parar, mesmo errando.' },
    { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave e ouça o equilíbrio entre as mãos, o tempo e a escolha de timbres.' }
  ],

  voz: [
    { m: 'Fundamentos', t: 'Respiração diafragmática', g: 'Inspire expandindo o abdômen, sem subir os ombros. Solte o ar em "sss" e cronometre (meta: 20 a 30 segundos).' },
    { m: 'Fundamentos', t: 'Aquecimento vocal', g: 'Vibração de lábios (brrr) e de língua em escalas de 5 notas, subindo meio tom. 5 a 10 minutos, sem forçar. Beba água; pare se doer.' },
    { m: 'Fundamentos', t: 'Afinação com referência', g: 'Cante notas sustentadas junto de um teclado. Use um app afinador para ver se a nota está certa.' },
    { m: 'Fundamentos', t: 'Extensão e registro', g: 'Descubra sua nota mais grave e mais aguda confortáveis. Anote para escolher o tom das músicas.' },
    { m: 'Técnica', t: 'Apoio e projeção', g: 'Frases em "mã-mê-mi-mó-mu" em escalas, mantendo o apoio do abdômen sem apertar a garganta.' },
    { m: 'Técnica', t: 'Vogais e dicção', g: 'Leia a letra exagerando a articulação. Depois cante mantendo as vogais abertas e claras.' },
    { m: 'Técnica', t: 'Intervalos', g: 'Cante terças, quintas e oitavas a partir de uma nota de referência (Dó–Mi, Dó–Sol, Dó–Dó).' },
    { m: 'Técnica', t: 'Passagem de registro', g: 'Sirene suave do grave ao agudo em "u" ou "ng", buscando passar sem quebra brusca.' },
    { m: 'Musicalidade', t: 'Interpretação e dinâmica', g: 'Marque na letra onde cantar mais suave e onde crescer. Cante com intenção no texto.' },
    { m: 'Musicalidade', t: 'Segunda voz', g: 'Cante uma terça acima ou abaixo da melodia principal sobre uma gravação.' },
    { m: 'Musicalidade', t: 'Cantar tocando', g: 'Combine a voz com o instrumento que você mais domina (baixo ou violão) em uma música simples.' },
    { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave uma música. Avalie afinação, respiração (onde faltou ar) e dicção.' }
  ]
};

// Modelo genérico para instrumentos criados pela pessoa.
// Serve para qualquer instrumento; a ideia é editar depois.
const GENERIC_LESSON_PLAN = [
  { m: 'Fundamentos', t: 'Postura, afinação e aquecimento', g: 'Ajuste a postura e afine o instrumento. Faça 5 minutos de aquecimento leve antes de tocar.' },
  { m: 'Fundamentos', t: 'Ritmo com metrônomo', g: 'Toque notas ou acordes simples em semínimas e colcheias a 60 BPM, contando em voz alta. Suba de 5 em 5 BPM.' },
  { m: 'Técnica', t: 'Escalas ou exercícios técnicos', g: 'Escolha um exercício básico do instrumento (escala, rudimento ou padrão) e repita devagar até sair limpo.' },
  { m: 'Técnica', t: 'Leitura de cifra ou partitura', g: 'Leia uma cifra ou partitura simples e toque sem parar, mesmo errando. Marque os trechos difíceis.' },
  { m: 'Musicalidade', t: 'Tocar junto da música', g: 'Escolha uma música do repertório e toque junto da gravação do início ao fim.' },
  { m: 'Musicalidade', t: 'Gravação e autoavaliação', g: 'Grave 2 minutos tocando. Ouça e anote o que melhorar no próximo ciclo.' }
];
