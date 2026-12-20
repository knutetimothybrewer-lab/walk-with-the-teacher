/* talk-breaks.js: partner "talk break" cards inside the daily sims.
   Every sim's render() calls TALK.at(S.step, app) right after it draws a step. If this page has a talk break for
   that step, a card goes at the top of the step: one question for the student and a partner to talk about for
   about a minute. Nothing is graded or saved to the results card, and nothing is locked: absent students read the
   question, answer it out loud or in their head, and go on. "We talked" folds the card for the rest of the visit.
   Prompts are keyed by the sim's folder name and the step's index in that sim's STEPS list (0 = the name screen).
   Each prompt is [English, Spanish]. Never ask students to share private experiences; ask for opinions,
   predictions and explanations. */
(function () {
  var P = {
    'unit1-day1-checkup-clinic': {
      2: ['Before you open the chart: which number do you think surprises teens most, heart rate, blood pressure, sleep or blood sugar? Why?',
          'Antes de abrir la tabla: ¿qué número crees que sorprende más a los adolescentes: el pulso, la presión arterial, el sueño o el azúcar en la sangre? ¿Por qué?'],
      7: ['Name one sign that something needs the ER and not urgent care or the school nurse. Does your partner agree?',
          'Nombra una señal de que algo necesita la sala de emergencias y no atención urgente ni la enfermera escolar. ¿Tu compañero está de acuerdo?']
    },
    'unit1-day2-body-lab': {
      1: ['Predict: if an artery gets half as wide, does blood flow drop by half, or by much more? Convince your partner.',
          'Predice: si una arteria queda la mitad de ancha, ¿el flujo de sangre baja a la mitad o mucho más? Convence a tu compañero.'],
      3: ['Jordan can change only one habit this month. Which one should come first, and why?',
          'Jordan solo puede cambiar un hábito este mes. ¿Cuál debería ser el primero y por qué?']
    },
    'unit1-day3-step-lab': {
      1: ['Guess how many steps a minute counts as brisk walking. Both of you guess, then see who is closer.',
          'Adivina cuántos pasos por minuto cuentan como caminar a paso rápido. Los dos adivinen y vean quién se acerca más.'],
      4: ['Where in a school day do students sit the longest without a break? Trade one idea to break it up.',
          '¿En qué parte del día escolar pasan los estudiantes más tiempo sentados sin pausa? Intercambien una idea para romperlo.']
    },
    'unit1-day4-exercise-inside-out': {
      2: ['Predict: when someone starts exercising, what changes first, the heart, the lungs or the muscles? Explain your pick.',
          'Predice: cuando alguien empieza a hacer ejercicio, ¿qué cambia primero: el corazón, los pulmones o los músculos? Explica tu respuesta.'],
      4: ['What fitness myth do you hear most? Where do people pick it up?',
          '¿Qué mito sobre el ejercicio escuchas más? ¿De dónde lo saca la gente?']
    },
    'unit1-day5-goal-studio': {
      2: ['Say a sample goal out loud. Your partner checks: could you tell on Friday whether it happened?',
          'Di una meta de ejemplo en voz alta. Tu compañero revisa: ¿se podría saber el viernes si se cumplió?'],
      3: ['What usually gets in the way of a new habit? Your partner suggests an if-then backup for it.',
          '¿Qué suele interponerse en un hábito nuevo? Tu compañero sugiere un plan "si pasa esto, entonces haré…".']
    },
    'unit2-day1-continuum-lab': {
      2: ['Predict: over two weeks, what could move someone toward thriving? What could move them toward struggling?',
          'Predice: en dos semanas, ¿qué podría mover a alguien hacia estar muy bien? ¿Qué podría moverlo hacia tener dificultades?'],
      6: ['What phrase about mental health do you hear most at school? What is a better way to say it?',
          '¿Qué frase sobre la salud mental escuchas más en la escuela? ¿Cuál sería una mejor manera de decirlo?']
    },
    'unit2-day2-pressure-lab': {
      3: ['Explain the stress alarm to your partner in one sentence, no notes. Then switch.',
          'Explica la alarma del estrés a tu compañero en una oración, sin notas. Luego cambien.'],
      6: ['Before a big test, which brake works best: slow breathing, moving or talking to someone? Why?',
          'Antes de un examen importante, ¿qué freno funciona mejor: respirar lento, moverse o hablar con alguien? ¿Por qué?']
    },
    'unit2-day3-toolkit': {
      1: ['Name a coping move that feels good now but backfires later. Why do people still pick it?',
          'Nombra una forma de enfrentar algo que se siente bien ahora pero sale mal después. ¿Por qué la gente la elige igual?'],
      4: ['Enjoyment, satisfaction or meaning: which one do teens get the least of? Agree or disagree with your partner.',
          'Disfrute, satisfacción o propósito: ¿de cuál tienen menos los adolescentes? Pónganse de acuerdo o no con tu compañero.']
    },
    'unit2-day4-signal-check': {
      4: ['Why is it hard to tell whether a post is a joke or a warning sign? What would you look for?',
          '¿Por qué es difícil saber si una publicación es una broma o una señal de alerta? ¿Qué buscarías?'],
      5: ['Explain to your partner the difference between a warning sign and a red flag.',
          'Explica a tu compañero la diferencia entre una señal de alerta y una señal de peligro.']
    },
    'unit2-day5-text-a-friend': {
      3: ['Why do people avoid asking a friend directly about suicide? What does research say asking does?',
          '¿Por qué la gente evita preguntarle directamente a un amigo sobre el suicidio? ¿Qué dice la investigación sobre preguntar?'],
      4: ['Think of one adult at school you could walk a friend to. (No need to say a name.) What makes that person a good choice?',
          'Piensa en un adulto de la escuela con quien podrías llevar a un amigo. (No hace falta decir el nombre.) ¿Por qué esa persona es buena opción?']
    },
    'unit3-day1-two-neighborhoods': {
      2: ['Predict: if two teens make the exact same choices in different neighborhoods, will they end up equally healthy? Why?',
          'Predice: si dos adolescentes toman las mismas decisiones en barrios distintos, ¿terminarán igual de sanos? ¿Por qué?'],
      6: ['You have $1 million for Harbor View. What would you fund first? Try to convince your partner.',
          'Tienes $1 millón para Harbor View. ¿Qué financiarías primero? Trata de convencer a tu compañero.']
    },
    'unit3-day3-exposure-dial': {
      2: ['Same earbuds, same song. What makes it riskier for one person than for another?',
          'Los mismos audífonos, la misma canción. ¿Qué lo hace más riesgoso para una persona que para otra?'],
      6: ['You coach on a code-red air day. Cancel practice, move it or change it? Decide together.',
          'Eres entrenador en un día de aire en código rojo. ¿Cancelas la práctica, la mueves o la cambias? Decidan juntos.']
    },
    'unit3-day4-feed-check': {
      1: ['Guess what share of teens at a typical school vape. Compare guesses. Why do people guess high?',
          'Adivina qué parte de los adolescentes de una escuela típica vapea. Comparen. ¿Por qué la gente adivina alto?'],
      3: ['What is the first thing you check before you share a health post? Compare your habits.',
          '¿Qué es lo primero que revisas antes de compartir una publicación de salud? Comparen sus hábitos.']
    },
    'unit4-phone-slot-machine': {
      2: ['Predict: does a reward that comes at random keep people tapping longer than one that comes every time? Why?',
          'Predice: ¿una recompensa que llega al azar hace que la gente toque más tiempo que una que llega siempre? ¿Por qué?'],
      6: ['Which phone habit is hardest for teens to change? Your partner suggests one if-then plan for it.',
          '¿Qué hábito con el teléfono es el más difícil de cambiar para los adolescentes? Tu compañero sugiere un plan "si… entonces…".']
    },
    'unit4-day1-synapse-lab': {
      2: ['Is dopamine the "pleasure chemical," or something else? Explain it to your partner in one sentence.',
          '¿La dopamina es la "sustancia del placer" o algo más? Explícalo a tu compañero en una oración.'],
      5: ['Jordan and Riley: what puts one more at risk than the other? Agree on the biggest factor.',
          'Jordan y Riley: ¿qué pone a uno en más riesgo que al otro? Pónganse de acuerdo en el factor más grande.']
    },
    'unit4-day2-vape-ad-lab': {
      3: ['If a company wanted to sell to teens, which trick would work best on people your age? Why?',
          'Si una empresa quisiera venderles a adolescentes, ¿qué truco funcionaría mejor con gente de tu edad? ¿Por qué?'],
      5: ['How could you turn that same trick against the vape companies?',
          '¿Cómo podrías usar ese mismo truco en contra de las empresas de vapeadores?']
    },
    'unit4-day3-one-night': {
      2: ['Predict: two friends drink the same amount. Who ends up with the higher BAC, and why?',
          'Predice: dos amigos beben la misma cantidad. ¿Quién termina con el nivel de alcohol en la sangre más alto y por qué?'],
      5: ['Who makes money from Alex\u2019s night? Name as many as you can in 30 seconds.',
          '¿Quién gana dinero con la noche de Alex? Nombren todos los que puedan en 30 segundos.']
    },
    'unit4-day4-pills-and-fentanyl': {
      2: ['Can anyone tell a fake pill from a real one just by looking? What does your partner think?',
          '¿Alguien puede distinguir una pastilla falsa de una real solo con mirarla? ¿Qué piensa tu compañero?'],
      4: ['Walk your partner through the first two things you would do if a friend would not wake up.',
          'Explica a tu compañero las dos primeras cosas que harías si un amigo no despertara.']
    },
    'unit4-day5-group-chat': {
      1: ['What keeps people scrolling longer than they planned? Each of you name one thing.',
          '¿Qué hace que la gente siga deslizando más de lo que planeaba? Cada uno nombre una cosa.'],
      5: ['Think of a post you saw this week. What tactic was inside it?',
          'Piensa en una publicación que viste esta semana. ¿Qué táctica tenía?']
    },
    'unit5-day2-data-detective': {
      3: ['Predict: bet $10 a hundred times on a game with a house edge. Do you end up ahead, even or behind?',
          'Predice: apuestas $10 cien veces en un juego con ventaja para la casa. ¿Terminas ganando, igual o perdiendo?'],
      4: ['Someone says a number is "due" to hit. Explain to your partner why that is wrong.',
          'Alguien dice que a un número "le toca" salir. Explica a tu compañero por qué eso es un error.']
    },
    'unit5-day2-game-studio': {
      2: ['If you designed a game to keep people playing, what would you add? Why does it work on the brain?',
          'Si diseñaras un juego para que la gente siga jugando, ¿qué agregarías? ¿Por qué funciona en el cerebro?'],
      5: ['Could you pitch your game honestly? Would anyone still play it?',
          '¿Podrías presentar tu juego con honestidad? ¿Alguien lo jugaría igual?']
    },
    'unit5-day3-near-miss': {
      2: ['Does a near miss feel closer to a win or to a loss? Agree on an answer before you spin.',
          '¿Un "casi gano" se siente más como ganar o como perder? Pónganse de acuerdo antes de girar.'],
      4: ['Explain the gas pedal and brakes idea to your partner in your own words.',
          'Explica a tu compañero la idea del acelerador y los frenos con tus propias palabras.']
    },
    'unit5-day4-ad-teardown': {
      2: ['Which betting ad trick works best on teens? Why?',
          '¿Qué truco de los anuncios de apuestas funciona mejor con los adolescentes? ¿Por qué?'],
      4: ['"Risk-free first bet." What is the catch? Find it together.',
          '"Primera apuesta sin riesgo." ¿Cuál es la trampa? Encuéntrenla juntos.']
    },
    'unit5-day5-help-desk': {
      2: ['What warning sign would you notice first in a friend who bets? What would you say to them?',
          '¿Qué señal de alerta notarías primero en un amigo que apuesta? ¿Qué le dirías?'],
      3: ['Practice one way to say no to the betting pool, out loud, with your partner.',
          'Practica en voz alta con tu compañero una manera de decir que no a la apuesta del grupo.']
    },
    'unit6-day1-crash-lab': {
      3: ['Before you run it: when a car stops suddenly, what happens to a rider with no belt? Explain it to your partner.',
          'Antes de probarlo: cuando un auto se detiene de golpe, ¿qué le pasa a un pasajero sin cinturón? Explícalo a tu compañero.'],
      4: ['Why do people skip helmets or belts on short trips? What would change their minds?',
          '¿Por qué la gente no usa casco o cinturón en viajes cortos? ¿Qué les haría cambiar de idea?']
    },
    'unit6-day2-eyes-up': {
      2: ['Guess how far a car travels during a 5-second glance at a phone at 55 mph. Compare guesses.',
          'Adivina cuánto avanza un auto en 5 segundos mirando el teléfono a 55 mph. Comparen.'],
      4: ['What is one thing you would never post online, even to close friends? Why?',
          '¿Qué es algo que nunca publicarías en internet, ni siquiera para amigos cercanos? ¿Por qué?']
    },
    'unit6-day3-first-five': {
      2: ['What three things does a 911 dispatcher need to hear first? Agree with your partner.',
          '¿Qué tres cosas necesita oír primero la persona que contesta el 911? Pónganse de acuerdo.'],
      5: ['What is one myth people believe about organ donation? Where do you think it comes from?',
          '¿Cuál es un mito que la gente cree sobre la donación de órganos? ¿De dónde crees que viene?']
    },
    'unit6-day4-home-base': {
      1: ['What is the most dangerous spot in a typical home? Each pick one and defend it.',
          '¿Cuál es el lugar más peligroso de una casa típica? Cada uno elija uno y defiéndalo.'],
      2: ['Which household products are most likely to poison a small child? Name three together.',
          '¿Qué productos de la casa tienen más probabilidad de envenenar a un niño pequeño? Nombren tres juntos.']
    },
    'unit6-day5-hazard-spotter': {
      1: ['Think of a job a teen might have. What is the biggest hazard there?',
          'Piensa en un trabajo que podría tener un adolescente. ¿Cuál es el mayor peligro ahí?'],
      5: ['How would you tell a boss something is not safe? Practice one calm, clear line.',
          '¿Cómo le dirías a un jefe que algo no es seguro? Practica una frase calmada y clara.']
    },
    'unit7-day1-fuel-lab': {
      2: ['Predict: which has the most calories per gram, carbs, protein or fat?',
          'Predice: ¿qué tiene más calorías por gramo: los carbohidratos, las proteínas o las grasas?'],
      4: ['Which meal of a teen\u2019s day is easiest to improve? Compare ideas.',
          '¿Qué comida del día de un adolescente es la más fácil de mejorar? Comparen ideas.']
    },
    'unit7-day2-label-lab': {
      4: ['Guess how many grams of added sugar are in a 20-ounce soda. Closest guess wins.',
          'Adivina cuántos gramos de azúcar agregada tiene un refresco de 20 onzas. Gana el que se acerque más.'],
      5: ['How many energy drinks would put a teen over 100 mg of caffeine? Each guess, then check.',
          '¿Cuántas bebidas energéticas harían que un adolescente pase de 100 mg de cafeína? Adivinen y luego revisen.']
    },
    'unit7-day3-ring-lab': {
      3: ['Talk test: march in place and read this question out loud to your partner. Could you talk easily? What intensity is that?',
          'Prueba del habla: marcha en tu lugar y lee esta pregunta en voz alta a tu compañero. ¿Pudiste hablar fácil? ¿Qué intensidad es esa?'],
      4: ['Which of the three teen weeks is most realistic for a student here? What is it missing?',
          '¿Cuál de las tres semanas de adolescentes es la más realista para un estudiante de aquí? ¿Qué le falta?']
    },
    'unit7-day4-feed-check': {
      1: ['How can you tell a post is a paid ad when it does not say so? List two clues.',
          '¿Cómo saber si una publicación es un anuncio pagado cuando no lo dice? Nombren dos pistas.'],
      4: ['Why do edited photos still affect people even when they know the photos are edited?',
          '¿Por qué las fotos editadas siguen afectando a la gente aunque sepa que están editadas?']
    },
    'unit7-day5-food-line': {
      2: ['Predict: what share of a teen\u2019s calories comes from ultra-processed food?',
          'Predice: ¿qué parte de las calorías de un adolescente viene de alimentos ultraprocesados?'],
      4: ['With $10 for a whole day of food, what would you buy first? Plan it together.',
          'Con $10 para la comida de todo un día, ¿qué comprarías primero? Planéenlo juntos.']
    },
    'unit7-day6-my-plan': {
      2: ['Why is "move 60 minutes a day" a better goal than "lose 10 pounds"? Explain it to your partner.',
          '¿Por qué "moverme 60 minutos al día" es mejor meta que "bajar 10 libras"? Explícalo a tu compañero.'],
      5: ['What is most likely to knock a plan like this off track? Your partner suggests an if-then backup.',
          '¿Qué es lo que más probablemente sacaría de rumbo un plan así? Tu compañero sugiere un plan "si… entonces…".']
    },
    'unit8-day1-body-lab': {
      1: ['Why do people start puberty at such different ages? What does that mean for comparing yourself to others?',
          '¿Por qué la gente empieza la pubertad a edades tan distintas? ¿Qué significa eso al compararse con otros?'],
      5: ['Where do most teens get answers about their bodies? Which of those sources can you trust?',
          '¿Dónde busca la mayoría de los adolescentes respuestas sobre su cuerpo? ¿En cuáles de esas fuentes se puede confiar?']
    },
    'unit8-day2-read-the-signs': {
      2: ['Where is the line between caring and controlling in a relationship? Name one example of each.',
          '¿Dónde está la línea entre cuidar y controlar en una relación? Den un ejemplo de cada uno.'],
      4: ['Say one boundary out loud, calmly. Your partner rates it: clear, or not yet?',
          'Di un límite en voz alta, con calma. Tu compañero lo califica: ¿claro o todavía no?']
    },
    'unit8-day3-ask-listen-respect': {
      2: ['What does a "yellow light" look like in real life? Agree on one example.',
          '¿Cómo se ve una "luz amarilla" en la vida real? Pónganse de acuerdo en un ejemplo.'],
      5: ['What makes it hard to step in when you see something wrong? What makes it easier?',
          '¿Qué hace difícil intervenir cuando ves algo que está mal? ¿Qué lo hace más fácil?']
    },
    'unit8-day4-microscope-lab': {
      2: ['Which myth about how HIV spreads do people still believe? Why does it stick around?',
          '¿Qué mito sobre cómo se transmite el VIH sigue creyendo la gente? ¿Por qué sigue existiendo?'],
      5: ['Why do people avoid getting tested? What would make it easier?',
          '¿Por qué la gente evita hacerse pruebas? ¿Qué lo haría más fácil?']
    },
    'unit8-day5-crossroads': {
      3: ['Walk through the STOP steps with your partner for one pressure situation from today.',
          'Repasen con tu compañero los pasos de STOP para una situación de presión de la clase de hoy.'],
      4: ['Practice one pressure line and one comeback, out loud.',
          'Practiquen en voz alta una frase de presión y una respuesta.']
    },
    'unit8-day6-help-map': {
      3: ['A friend tells you something serious and says "don\u2019t tell anyone." What do you say back?',
          'Un amigo te cuenta algo serio y te dice "no le digas a nadie". ¿Qué le respondes?']
    }
  };

  var page = (location.pathname.match(/([^\/]+)\/(?:index\.html)?$/) || [])[1] || '';
  var mine = P[page] || {};
  var seen = {};
  function es() { try { return localStorage.getItem('health-lang') === 'es'; } catch (e) { return false; } }
  function css() {
    if (document.getElementById('talk-css')) return;
    var st = document.createElement('style'); st.id = 'talk-css';
    st.textContent = '.talkb{margin:0 0 16px;padding:14px 16px;border:2px dashed #c98f00;border-radius:14px;background:#fff6d6;color:#2a2100;box-shadow:0 2px 10px rgba(0,0,0,.12);font-size:18px;line-height:1.45}' +
      '.talkb .tk{font-weight:800;letter-spacing:.04em;text-transform:uppercase;font-size:13px;color:#8a6100;margin-bottom:4px}' +
      '.talkb .tq{font-weight:700}.talkb .ta{opacity:.75;font-size:14px;margin-top:6px}' +
      '.talkb button{margin-top:10px;font:inherit;font-size:15px;font-weight:700;padding:6px 14px;border-radius:10px;border:2px solid #c98f00;background:#ffe9a3;color:#2a2100;cursor:pointer}' +
      '.talkb.done{padding:6px 12px;font-size:14px;opacity:.7}.talkb.done .tq,.talkb.done .ta,.talkb.done button{display:none}';
    document.head.appendChild(st);
  }
  function at(step, app) {
    var p = mine[step];
    if (!p || !app) return;
    css();
    var e = es(), d = document.createElement('div');
    d.className = 'talkb' + (seen[step] ? ' done' : '');
    d.setAttribute('role', 'note');
    d.innerHTML = '<div class="tk">' + (e ? '🗣 Pausa para hablar · 1 minuto' : '🗣 Talk break · 1 minute') + (seen[step] ? (e ? ' ✓' : ' ✓') : '') + '</div>' +
      '<div class="tq"></div><div class="ta">' + (e ? '¿Trabajas solo? Responde en voz alta o en tu cabeza y sigue. No se califica.'
      : 'Working alone? Answer out loud or in your head, then go on. Not graded.') + '</div>' +
      '<button type="button">' + (e ? 'Ya hablamos ✓' : 'We talked ✓') + '</button>';
    d.querySelector('.tq').textContent = e ? p[1] : p[0];
    d.querySelector('button').onclick = function () { seen[step] = true; d.classList.add('done'); d.querySelector('.tk').textContent += ' ✓'; };
    app.insertBefore(d, app.firstChild);
  }
  window.TALK = { at: at, prompts: P };
})();
