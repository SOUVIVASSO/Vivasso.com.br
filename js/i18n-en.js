// Versao em ingles do site da Vivasso. So carrega quando a pessoa escolhe a bandeira dos EUA.
// Traduz os textos da pagina (e os que o site cria depois) usando o dicionario abaixo.
// Textos que nao estao no dicionario ficam como estao (em portugues).
(function () {
  "use strict";
  var D = {
    "O Circuito das Estações levou o Soul Experience ao Iguatemi Bosque, em Fortaleza, das 6h às 9h30. Foram cinco estações de movimento, Bike, WolfFit, Yoga, Dance Mix e Aerobox, cada uma com um momento LoveNuts.": "Circuito das Estações (Seasons Circuit) brought Soul Experience to Iguatemi Bosque, in Fortaleza, from 6am to 9:30am. There were five movement stations, Bike, WolfFit, Yoga, Dance Mix and Aerobox, each with a LoveNuts moment.",
    // seguir
    "Seguir": "Follow", "Seguindo": "Following", "Deixar de seguir": "Unfollow", "Seguir esta pessoa": "Follow this person",
    "← Voltar ao feed": "← Back to the feed", "Não encontramos essa pessoa.": "We couldn't find this person.", "Este é o seu perfil": "This is your profile",
    "Ainda não publicou nada": "Hasn't posted anything yet", "Quando essa pessoa publicar, os posts aparecem aqui.": "When this person posts, the posts will show up here.",
    "seguidores": "followers", "seguindo": "following",
    "Conte como foi, faça uma pergunta ou ajude outras pessoas com as dúvidas sobre os eventos.": "Tell us how it went, ask a question or help others with their questions about the events.",
    // feed unico (antigo forum)
    "No feed, conte o que achou dos eventos, faça perguntas ou ajude outras pessoas com as dúvidas sobre os eventos. Tudo fica aberto para quem curte a cidade.": "In the feed, tell us what you thought of the events, ask questions or help others with their questions about the events. Everything is open to people who love the city.",
    "Entre para contar como foi, perguntar ou ajudar": "Sign in to tell us how it went, ask or help",
    "Conte como foi, faça uma pergunta ou ajude alguém": "Tell us how it went, ask a question or help someone",
    "Sobre qual evento? (opcional)": "About which event? (optional)", "Enviar mensagem": "Send message", "Responda ou comente": "Reply or comment",
    "Ainda não há publicações": "No posts yet", "Foi a algum evento ou tem uma dúvida? Seja a primeira pessoa a publicar.": "Been to an event or have a question? Be the first to post.",
    "A 3ª edição vem aí.": "The 3rd edition is coming.", "Entre na lista de espera e seja avisado primeiro.": "Join the waitlist and be the first to know.", "Entrar na lista de espera": "Join the waitlist",
    "Com a sua conta você marca “eu vou” nos eventos, comenta e tira dúvidas, guarda os seus eventos e junta carimbos no passaporte.": "With your account you can mark “I'm going” on events, comment and ask questions, save your events and collect stamps in your passport.",
    "Quem somos": "Who we", "nós": "are",
    // filtros do calendario
    "Categoria": "Category", "Bairro": "Neighborhood", "Quando": "When", "Qualquer data": "Any date", "Todas": "All", "Limpar": "Clear",
    // textos novos (calendario, avaliacoes do Google, feed)
    "este mês": "this month",
    "Corridas, aulas, feiras e experiências de bem-estar em Fortaleza, num só lugar.": "Runs, classes, fairs and wellness experiences in Fortaleza, all in one place.",
    "Veja os destaques do mês aqui.": "See this month's highlights here.",
    "Já viveu a experiência com a Vivasso?": "Have you lived the Vivasso experience?",
    "Conte pra gente como foi.": "Tell us how it went.",
    "Avaliar a Vivasso no Google": "Rate Vivasso on Google",
    "Ler o comentário completo": "Read the full review",
    "Local Guide · 23 avaliações · 17 fotos": "Local Guide · 23 reviews · 17 photos",
    "Local Guide · 13 avaliações · 19 fotos": "Local Guide · 13 reviews · 19 photos",
    "6 avaliações · 8 fotos": "6 reviews · 8 photos",
    "um mês atrás": "a month ago", "Editado um mês atrás": "Edited a month ago",
    "Foi a algum evento? Deixe um recado para a cidade: o que achou, o que ficou legal e o que pode melhorar.": "Been to an event? Leave a note for the city: what you thought, what was great and what could be better.",
    "Foi a algum evento? Entre para contar como foi": "Been to an event? Sign in to tell us how it went",
    // menu, topo e rodape
    "Cadastro de organizadora": "Organizer sign-up", "Pedir aprovação": "Request approval",
    "Cadastro em análise": "Sign-up under review", "Cadastro não aprovado": "Sign-up not approved",
    "Falar com a Vivasso": "Talk to Vivasso",
    "Passaporte Vivasso": "Vivasso Passport", "Meu passaporte": "My passport", "Eu fui": "I went",
    "Carimbo no passaporte ✓": "Stamped in passport ✓", "Para quem vive a cidade": "For people who live the city",
    "Entre para abrir o seu passaporte": "Sign in to open your passport", "Ver o Calendário": "See the Calendar",
    "Passaporte em branco": "Blank passport", "Primeiro passo": "First step", "Descobrindo Fortaleza": "Discovering Fortaleza",
    "Rotina wellness": "Wellness routine", "Fortaleza em movimento": "Fortaleza on the move",
    "Cada evento de Fortaleza em que você vai ganha um carimbo. Junte carimbos, suba de nível e veja por onde você já andou.": "Every Fortaleza event you attend earns a stamp. Collect stamps, level up and see where you've been.",
    "Para você": "For you", "Meus carimbos": "My stamps",
    "Responder 3 perguntas rápidas": "Answer 3 quick questions", "Mudar minhas respostas": "Change my answers",
    "O que você curte?": "What do you enjoy?", "Quando você costuma sair?": "When do you usually go out?", "Quanto quer gastar?": "How much do you want to spend?",
    "Durante a semana": "On weekdays", "Fim de semana": "On weekends", "Tanto faz": "Either", "Só eventos grátis": "Free events only", "Qualquer valor": "Any price",
    "Salvar e ver sugestões": "Save and see suggestions",
    "Em alta": "Trending",
    "A Vivasso é agência e produtora de eventos, e também atua com marcas, criadores e organizadores de eventos de bem-estar em Fortaleza.": "Vivasso is an agency and event producer, and also works with brands, creators and wellness event organizers in Fortaleza.",
    "Agência e produtora de eventos de": "Agency and event producer in", "Quem está por trás da Vivasso": "Who is behind Vivasso",
    "Idealizador · Diretor e CEO": "Founder · Director and CEO",
    "João Victor é o idealizador da Vivasso e está à frente da agência e produtora de eventos, em Fortaleza. Foi dele a ideia do Soul Experience, o encontro de bem-estar que reúne movimento, marcas e pessoas.": "João Victor is the founder of Vivasso and leads the agency and event producer in Fortaleza. Soul Experience, the wellness gathering that brings together movement, brands and people, was his idea.",
    "O trabalho dele é aproximar pessoas, marcas e criadores do universo wellness, com eventos e projetos que fazem bem para o corpo, a mente e a cidade.": "His work is to bring people, brands and creators from the wellness world closer, with events and projects that are good for the body, the mind and the city.",
    "Acompanhar no Instagram @souvivasso →": "Follow on Instagram @souvivasso →",
    "Bem-estar que se vive": "Wellness we live", "junto": "together",
    "A Vivasso é uma agência e produtora de eventos de wellness, de Fortaleza. Criamos experiências de bem-estar, mostramos o que está rolando de melhor na cidade e conectamos marcas, criadores e pessoas que querem viver bem.": "Vivasso is a wellness agency and event producer from Fortaleza. We create well-being experiences, show what is best in the city and connect brands, creators and people who want to live well.",
    "Acreditamos que cuidar do corpo, da mente e das emoções fica melhor junto.": "We believe that taking care of the body, mind and emotions is better together.",
    "Que bem-estar não é luxo nem moda, é um jeito de viver a cidade com mais leveza.": "That well-being is not a luxury or a trend, it is a way of living the city more lightly.",
    "E que toda marca, quando tem propósito e encontra as pessoas certas, ganha vida.": "And that every brand, when it has purpose and meets the right people, comes alive.",
    "O que fazemos": "What we do", "O que nos diferencia": "What sets us apart", "Missão": "Mission", "Visão": "Vision", "Valores": "Values",
    "Produzimos eventos próprios, como o Soul Experience. Mantemos o calendário de bem-estar de Fortaleza. E ajudamos marcas e organizadores com captação de patrocínio, agenciamento de criadores e divulgação.": "We produce our own events, such as Soul Experience. We keep Fortaleza's wellness calendar. And we help brands and organizers with sponsorship, creator management and promotion.",
    "Juntamos no mesmo lugar quem faz e quem vive o wellness: produzimos eventos, mostramos todos os outros da cidade e abrimos espaço para qualquer organizador publicar o seu. Cada edição do Soul Experience ganha nome, cores e clima próprios.": "We bring together in one place those who make and those who live wellness: we produce events, show all the others in the city and open space for any organizer to publish theirs. Each edition of Soul Experience gets its own name, colors and mood.",
    "Aproximar pessoas e marcas por meio de experiências de bem-estar que fazem bem para o corpo, a mente e a cidade.": "To bring people and brands together through well-being experiences that are good for the body, the mind and the city.",
    "Ser a referência em experiências de wellness em Fortaleza e levar esse jeito de viver para mais lugares.": "To be the reference for wellness experiences in Fortaleza and take this way of living to more places.",
    "Cuidado com as pessoas": "Care for people", "Leveza": "Lightness", "Comunidade": "Community", "Verdade no que mostramos": "Honesty in what we show",
    ", idealizador, diretor e CEO. Idealizou a Vivasso e o Soul Experience.": ", founder, director and CEO. He created Vivasso and Soul Experience.",
    "A Vivasso é uma agência e produtora de eventos de wellness, de Fortaleza. Criamos experiências de bem-estar, levamos marcas para dentro delas e mostramos o que está rolando de melhor na cidade.": "Vivasso is a wellness agency and event producer from Fortaleza. We create well-being experiences, bring brands into them and show what is best in the city.",
    "Visibilidade passa, experiência fica.": "Visibility fades, experience stays.",
    "Acreditamos em movimento, em presença real e em encontros que fazem bem de verdade, para o corpo, a mente e a cidade.": "We believe in movement, real presence and gatherings that truly do good, for the body, the mind and the city.",
    "Uma marca não cresce falando mais. Cresce quando as pessoas a vivem.": "A brand does not grow by talking more. It grows when people live it.",
    "Por isso a gente fala claro, cria com intenção e busca reação, não só alcance. Não queremos parecer criativos, queremos ser relevantes.": "That is why we speak clearly, create with intention and look for reaction, not just reach. We do not want to look creative, we want to be relevant.",
    "Produzimos eventos próprios, como o Soul Experience, e levamos marcas para dentro deles com ativações feitas para serem vividas, não só vistas. Também mantemos o calendário de bem-estar de Fortaleza e cuidamos de patrocínio, criadores e divulgação.": "We produce our own events, such as Soul Experience, and bring brands into them with activations made to be lived, not just seen. We also keep Fortaleza's wellness calendar and handle sponsorship, creators and promotion.",
    "O evento é a nossa vitrine: nele a marca encontra o público de verdade. Juntamos no mesmo lugar quem faz e quem vive o wellness, com qualidade de experiência premium e ao alcance de mais gente, e abrimos espaço para qualquer organizador publicar o seu evento.": "The event is our showcase: it is where a brand meets the real audience. We bring together in one place those who make and those who live wellness, with premium experience quality within reach of more people, and we open space for any organizer to publish their event.",
    "Transformar marcas e momentos de bem-estar em experiências desejadas, que geram movimento real e aproximam pessoas.": "To turn brands and well-being moments into desired experiences that create real movement and bring people together.",
    "Ser referência em experiências de wellness em Fortaleza, reconhecida por ações que saem do óbvio e geram impacto real.": "To be a reference in wellness experiences in Fortaleza, recognized for actions that go beyond the obvious and create real impact.",
    "Experiência antes de exposição": "Experience before exposure", "Ações que geram movimento": "Actions that create movement", "Qualidade acima de tudo": "Quality above all", "Criatividade com propósito": "Creativity with purpose",
    "Sobre nós": "About us", "Conheça a Vivasso": "Get to know Vivasso",
    "“Acreditamos em movimento, em presença real e em encontros que fazem bem de verdade, para o corpo, a mente e a cidade.”": "“We believe in movement, real presence and gatherings that truly do good, for the body, the mind and the city.”",
    "Idealizador, diretor e CEO": "Founder, director and CEO",
    "Início": "Home",
    "Publique seu evento": "Submit your event", "Para quem organiza": "For organizers",
    "Publique": "Submit", "seu evento": "your event",
    "Tem uma corrida, aula, feira ou encontro em Fortaleza? Conte para a gente. A equipe da Vivasso confere as informações e, se estiver tudo certo, o evento entra no Calendário. É grátis.": "Running a race, class, fair or meetup in Fortaleza? Tell us. The Vivasso team checks the details and, if everything is right, the event goes into the Calendar. It's free.",
    "Primeiro, entre com a sua conta": "First, sign in to your account",
    "Para enviar um evento você entra com o Google (sem senha para decorar). Assim a gente sabe com quem falar se faltar alguma informação.": "To submit an event you sign in with Google (no password to remember). That way we know who to contact if something is missing.",
    "Entrar com Google": "Sign in with Google", "Terminar cadastro": "Finish sign-up",
    "O evento": "The event", "Onde": "Where", "Links e imagem": "Links and image", "Quem organiza": "Organizer",
    "Nome do evento *": "Event name *", "Tipo *": "Type *", "Data *": "Date *", "Horário *": "Time *",
    "Sobre o evento *": "About the event *", "Nome do local *": "Venue name *", "Endereço completo *": "Full address *",
    "Enviar para análise": "Send for review", "Recebemos o seu evento": "We got your event",
    "Avisar a Vivasso no WhatsApp": "Let Vivasso know on WhatsApp",
    "Obrigada! A equipe da Vivasso vai conferir as informações e, se faltar alguma coisa, entra em contato. Se estiver tudo certo, o evento entra no Calendário.": "Thank you! The Vivasso team will check the details and contact you if anything is missing. If everything is right, the event goes into the Calendar.",
    "Quer agilizar? Avise a gente pelo WhatsApp.": "Want to speed things up? Message us on WhatsApp.",
    "Soul Experience": "Soul Experience", "Calendário": "Calendar", "Entrar / Cadastrar-se": "Sign in / Sign up",
    "Agência e Produtora de Eventos Wellness": "Wellness Agency and Event Producer",
    "Criamos eventos e projetos de bem-estar e mostramos o que está rolando de melhor em Fortaleza.": "We create wellness events and projects and show the best of what is happening in Fortaleza.",
    "Calendário wellness de Fortaleza": "Fortaleza wellness calendar", "Ver os eventos →": "See the events →",
    "Em breve": "Coming soon", "Soul Experience, 3ª edição": "Soul Experience, 3rd edition", "Entrar na lista de espera →": "Join the waitlist →",
    "Aconteceu": "Happened", "Soul Experience, 2ª edição": "Soul Experience, 2nd edition", "Ver como foi →": "See how it went →",
    "Um encontro de bem-estar que reúne movimento, marcas e pessoas em experiências pensadas para a gente se cuidar junto. Nasceu para celebrar o bem-estar em todas as suas dimensões.": "A wellness gathering that brings together movement, brands and people in experiences designed for us to take care of ourselves together. It was born to celebrate wellness in all its dimensions.",
    "Já aconteceram duas edições: Pérola Tropical, em agosto de 2026, e Circuito das Estações, em novembro de 2026.": "Two editions have happened so far: Pérola Tropical, in August 2026, and Seasons Circuit, in November 2026.",
    "Entrar na lista de espera da 3ª edição": "Join the 3rd edition waitlist", "Saiba mais": "Learn more", "Ir para o site do Soul": "Go to the Soul website",
    "Conhecer o Soul Experience": "Discover Soul Experience", "Entrar na lista de espera": "Join the waitlist", "Ver como foi": "See how it went",
    "1ª edição · 21 de agosto de 2026": "1st edition · August 21, 2026", "2ª edição · 28 de novembro de 2026": "2nd edition · November 28, 2026",
    "Pérola Tropical": "Pérola Tropical", "Circuito das Estações": "Seasons Circuit",
    "Uma noite ao pôr do sol, à beira-mar de Fortaleza, com moda praia boho chic, no Sunrise Beach Club.": "An evening at sunset by the sea in Fortaleza, with boho chic beachwear, at Sunrise Beach Club.",
    "Cinco estações de movimento no Iguatemi Bosque, cada uma com um momento LoveNuts, e uma atividade surpresa no fim.": "Five movement stations at Iguatemi Bosque, each with a LoveNuts moment, and a surprise activity at the end.",
    "Marcas que já passaram pelo Soul Experience": "Brands that have been part of Soul Experience",
    "Sobre a Vivasso": "About Vivasso", "Uma agência e produtora de eventos de": "An agency and event producer in", "bem-estar": "wellness", "para quem quer viver mais vivo": "for people who want to live more fully",
    "A Vivasso é uma agência e produtora de eventos focada em wellness, em Fortaleza. A gente acredita que cuidar do corpo, da mente e das emoções fica melhor junto. Por isso criamos experiências que aproximam pessoas e marcas desse universo.": "Vivasso is an agency and event producer focused on wellness, in Fortaleza, Brazil. We believe that taking care of the body, mind and emotions is better together. That is why we create experiences that bring people and brands from this world closer.",
    "Criamos eventos": "We create events", "Experiências de bem-estar com identidade própria, como o Soul Experience, que a cada edição ganha nome, cores e clima novos.": "Wellness experiences with their own identity, like Soul Experience, which gets a new name, colors and mood with every edition.",
    "Mostramos a cidade": "We show the city", "Um calendário com o que está rolando em Fortaleza: corridas, aulas, feiras e encontros para você viver a cidade com mais leveza.": "A calendar of what is happening in Fortaleza: runs, classes, markets and gatherings so you can enjoy the city with more lightness.",
    "Formamos comunidade": "We build community", "Conectamos quem vive o wellness com as marcas e os criadores que fazem isso acontecer. Viva sua marca viva.": "We connect people who live wellness with the brands and creators who make it happen. Viva sua marca viva.",
    "Um encontro de bem-estar que reúne movimento, marcas e pessoas em experiências pensadas para a gente se cuidar junto. Nasceu para celebrar o bem-estar em todas as suas dimensões.": "A wellness gathering that brings together movement, brands and people in experiences designed for us to take care of ourselves together. It was born to celebrate wellness in all its dimensions.",
    "1ª edição": "1st edition", "2ª edição": "2nd edition", "Pérola Tropical": "Pérola Tropical", "Circuito das Estações": "Circuito das Estações (Seasons Circuit)",
    "A edição Pérola Tropical nasceu da fusão entre a delicadeza da pérola e a força do trópico. Assim como a pérola surge do mar, lenta, preciosa e única, essa edição celebrou a beleza que emerge do cuidado, da transformação e do que há de mais genuíno em cada mulher.": "The Pérola Tropical edition was born from the fusion of the delicacy of the pearl and the strength of the tropics. Just as the pearl emerges from the sea, slow, precious and unique, this edition celebrated the beauty that emerges from care, transformation and the most genuine side of every woman.",
    "Foi uma noite ao pôr do sol, à beira-mar de Fortaleza, com moda praia boho chic.": "It was an evening at sunset, by the sea in Fortaleza, with boho chic beachwear.",
    "Fotos oficiais": "Official photos", "Comprar fotos em alta": "Buy high-resolution photos", "Ouvir a playlist oficial": "Listen to the official playlist", "Ouvir a playlist oficial no Spotify": "Listen to the official playlist on Spotify",
    "Marcas participantes desta edição": "Brands in this edition",
    "O Circuito das Estações levou o Soul Experience ao Iguatemi Bosque, em Fortaleza, das 6h às 9h30. Foram cinco estações de movimento, cada uma com um momento LoveNuts.": "Circuito das Estações brought Soul Experience to Iguatemi Bosque, in Fortaleza, from 6am to 9:30am. There were five movement stations, each with a LoveNuts moment.",
    "No fechamento, todo mundo se encontrou numa atividade surpresa, com premiação especial.": "To close, everyone met for a surprise activity with a special prize.",
    "Quer saber da próxima edição?": "Want to hear about the next edition?", "Acompanhe no Instagram @souvivasso": "Follow us on Instagram @souvivasso", "Baixar foto": "Download photo",
    "O que está rolando": "What's happening", "Outros eventos que estão rolando": "Other events happening", "na cidade": "in the city",
    "Corridas, aulas, feiras e experiências de bem-estar em Fortaleza, num só lugar. Veja o resumo do mês e entre no calendário para ver tudo.": "Runs, classes, markets and wellness experiences in Fortaleza, all in one place. See the month summary and open the calendar to see everything.",
    "Rolando em Fortaleza": "Happening in Fortaleza", "Hoje": "Today", "Amanhã": "Tomorrow", "Fim de semana": "Weekend", "Próximos": "Upcoming",
    "Destaques do mês": "This month's highlights", "Ver no calendário": "See on the calendar", "Na comunidade": "In the community",
    "Aqui aparecem os eventos mais animados e o que a galera está comentando.": "Here you will see the liveliest events and what people are talking about.",
    "Entre com sua conta Google, marque “eu vou” nos eventos e deixe perguntas e comentários sobre eles.": "Sign in with your Google account, mark “I'm going” on events and leave questions and comments about them.",
    "Ir para o calendário": "Go to the calendar", "Mês e próximos dias": "This month and the next days", "Próximos eventos": "Upcoming events",
    "Abrir o calendário completo": "Open the full calendar", "Quem viveu, recomenda": "Those who lived it recommend it", "O que dizem sobre a": "What people say about", "Vivasso": "Vivasso",
    "no Google · 6 avaliações": "on Google · 6 reviews", "Avaliações públicas do perfil da Vivasso no Google.": "Public reviews from Vivasso's Google profile (kept in the original language).",
    "Vamos conversar?": "Shall we talk?", "Conte quem você é e o que procura. A gente responde.": "Tell us who you are and what you are looking for. We will reply.",
    "Sou marca e quero patrocinar": "I'm a brand and want to sponsor", "Sou influenciador": "I'm an influencer", "Tenho um evento para divulgar": "I have an event to promote",
    "E-mail": "Email", "Chamar agora": "Chat now", "Agência e produtora de eventos de wellness. Bem-estar para o corpo, a mente e a cidade.": "Wellness agency and event producer. Well-being for the body, the mind and the city.",
    "Navegue": "Navigate", "Contato": "Contact", "Legal": "Legal", "Política de Privacidade": "Privacy Policy (in Portuguese)", "Termos de Uso": "Terms of Use (in Portuguese)",
    "Política de Cookies": "Cookie Policy (in Portuguese)", "Gerenciar cookies": "Manage cookies", "Fale com a gente": "Talk to us",
    "© 2026 Vivasso. CNPJ 67.631.274/0001-50. Todos os direitos reservados.": "© 2026 Vivasso. CNPJ 67.631.274/0001-50. All rights reserved.", "Marcas e imagens de terceiros pertencem aos seus respectivos titulares.": "Third-party brands and images belong to their respective owners.",
    "Cookies, rapidinho.": "Cookies, quickly.", "Usamos cookies essenciais para o site funcionar e, se você deixar, cookies de estatísticas para melhorar o conteúdo. Saiba mais na": "We use essential cookies to make the site work and, if you allow it, statistics cookies to improve the content. Learn more in the",
    "Aceitar tudo": "Accept all", "Só os essenciais": "Essential only",
    // atributos e rotulos
    "Vivasso, página inicial": "Vivasso, home page", "Abrir menu": "Open menu", "Principal": "Main", "Viva sua marca viva": "Viva sua marca viva", "Fotos anteriores": "Previous photos", "Próximas fotos": "Next photos",
    "Edições do Soul Experience": "Soul Experience editions", "Estações do circuito": "Circuit stations", "Foto ampliada": "Enlarged photo", "Fechar": "Close", "Foto anterior": "Previous photo", "Próxima foto": "Next photo",
    "5 estrelas": "5 stars", "Informações legais": "Legal information", "Compartilhar e falar com a Vivasso": "Share and talk to Vivasso", "Compartilhar o site": "Share the site", "Compartilhar": "Share",
    "Instagram da Vivasso": "Vivasso on Instagram", "Chamar a Vivasso no WhatsApp": "Message Vivasso on WhatsApp", "Aviso de cookies": "Cookie notice",
    "Sunrise Beach Club, local da 1ª edição Pérola Tropical": "Sunrise Beach Club, venue of the 1st edition, Pérola Tropical",
    "Iguatemi Bosque, local da 2ª edição Circuito das Estações": "Iguatemi Bosque, venue of the 2nd edition, Circuito das Estações",
    // pagina do calendario
    "O que fazer": "What to do", "O que está rolando em Fortaleza: corridas, aulas, feiras e experiências que fazem bem. Veja por mês, semana ou ano.": "What is happening in Fortaleza: runs, classes, markets and feel-good experiences. View by month, week or year.",
    "Este fim de semana": "This weekend", "Em destaque": "Featured", "Grátis": "Free", "Filtros": "Filters", "Todos": "All",
    "Bem-estar": "Wellness", "Palco e Música": "Stage and Music", "Gastronomia": "Food", "Feiras e Família": "Markets and Family", "Mente e emoção": "Mind and emotion", "Movimento": "Movement",
    "Todos os bairros": "All neighborhoods", "Todos, inclusive os que já passaram": "All, including past events", "Só os próximos": "Upcoming only", "Já aconteceram": "Already happened",
    "Próximos 7 dias": "Next 7 days", "Próximos 30 dias": "Next 30 days", "Só grátis": "Free only", "Só em destaque": "Featured only", "Já aconteceu": "Already happened",
    "Mês": "Month", "Semana": "Week", "Ano": "Year", "Lista": "List", "Tipo de visão": "View type", "Anterior": "Previous", "Próximo": "Next", "Livre": "Free",
    "Nenhum evento neste dia. Toque em outro dia para ver o que está rolando.": "No events on this day. Tap another day to see what is happening.",
    "Nada por aqui com esses filtros. Tente outro dia ou outro assunto.": "Nothing here with these filters. Try another day or another topic.",
    "Datas, horários e preços podem mudar. Confira sempre no link de cada evento antes de se programar.": "Dates, times and prices may change. Always check each event's link before making plans.",
    "Toda semana": "Every week", "toda semana": "every week", "Atalhos": "Shortcuts", "Qua e Sáb": "Wed and Sat", "Idioma": "Language",
    "Blue, de frente para o mar": "Blue, facing the sea", "Rooftop do Hotel Gran Marquise, Av. Beira Mar, 3980": "Gran Marquise Hotel rooftop, Av. Beira Mar, 3980",
    "Informação de abril de 2026. Confirme o horário e o endereço no Instagram": "Information from April 2026. Confirm the time and address on Instagram",
    "Aula no terraço, com vagas limitadas. Confirme horário e inscrição no Instagram": "Class on the terrace, limited spots. Confirm the time and sign-up on Instagram", "antes de ir.": "before going.",
    "Adicionar à minha agenda": "Add to my calendar", "Como chegar": "Directions", "Mais informações": "More information", "Organização:": "Organizer:", "Contato:": "Contact:",
    // comunidade
    "Entre com o Google ou o Facebook, para ser mais rápido, ou use só o seu e-mail.": "Sign in with Google or Facebook, to be quicker, or just use your e-mail.", "Entrar com Facebook": "Sign in with Facebook",
    "ou use seu e-mail": "or use your e-mail", "Criar conta": "Create account", "Já tenho conta": "I already have an account",
    "Seu e-mail": "Your e-mail", "Senha (mínimo 8 caracteres)": "Password (at least 8 characters)", "Sua senha": "Your password",
    "Criar minha conta": "Create my account", "Entrar": "Sign in", "Esqueci minha senha": "I forgot my password",
    "Vincular contas": "Link accounts", "Vincular": "Link", "Desvincular": "Unlink", "Vinculado ✓": "Linked ✓", "E-mail e senha": "E-mail and password", "Vincular e-mail e senha": "Link e-mail and password",
    "Vincule outros jeitos de entrar à sua conta. Assim, se um dia você entrar por outro botão, o site sabe que é você, com os mesmos \"eu vou\", Passaporte e comentários.": "Link other ways to sign in to your account. That way, if you ever sign in with another button, the site knows it is you, with the same \"I'm going\", Passport and comments.",
    "Minha conta": "My account", "Seu espaço": "Your space", "Seus dados, seus eventos e o seu passaporte, tudo num lugar só.": "Your details, your events and your passport, all in one place.",
    "Entre para ver a sua conta": "Sign in to see your account", "Entre com o Google, o Facebook ou o seu e-mail.": "Sign in with Google, Facebook or your e-mail.",
    "Trocar foto": "Change photo", "Remover foto": "Remove photo", "Salvar nome": "Save name", "Como você quer ser chamada(o)": "What should we call you",
    "Meu passaporte": "My passport", "Meus eventos": "My events", "Carimbos, nível e sugestões para você": "Stamps, level and suggestions for you",
    "Onde eu vou, o que me interessa e meus comentários": "Where I'm going, what interests me and my comments", "Google, Facebook e e-mail na mesma conta": "Google, Facebook and e-mail in the same account",
    "Para quem organiza eventos": "For event organizers", "Administração": "Administration", "Só para a equipe da Vivasso": "Vivasso team only",
    "Sair": "Sign out", "Apagar minha conta": "Delete my account",
    "Fórum": "Forum", "Feed": "Feed",
  "Perguntar no feed": "Ask in the feed",
  "Fórum da Vivasso": "Vivasso Forum",
  "Fazer uma pergunta": "Ask a question",
  "Todas as conversas": "All conversations",
  "Publicar pergunta": "Post question",
  "Nova pergunta": "New question",
  "Cancelar": "Cancel",
  "Eu vou": "I'm going", "Curtir": "Like", "Comentar": "Comment", "Compartilhar": "Share", "Agenda": "Calendar", "Percurso": "Route", "Perguntas e comentários": "Questions and comments", "Deixar um comentário": "Leave a comment", "Fechar": "Close", "Tenho interesse neste evento": "I'm interested in this event", "Interesse marcado ✓": "Interest marked ✓",
    "Enviar": "Send", "Apagar": "Delete", "Seu comentário": "Your comment", "Ninguém comentou ainda. Seja a primeira pessoa.": "No comments yet. Be the first.",
    "Escreva aqui. Vale a pena ir? Que roupa usar? Alguém quer combinar?": "Write here. Is it worth going? What to wear? Anyone want to meet up?",
    "Como foi? Conte para as outras pessoas ou deixe seu feedback.": "How was it? Tell others or leave your feedback.",
    "Não deu para carregar os comentários agora.": "Could not load the comments right now.",
    "Entrar ou criar conta": "Sign in or create account", "Entre com sua conta Google. Se for a primeira vez, você cria a sua conta em seguida. Não tem senha para decorar.": "Sign in with your Google account. If it's your first time, you create your account right after. No password to remember.",
    "Entrar com Google": "Sign in with Google", "Falta só um passo": "Just one more step", "Escolha o apelido que as outras pessoas vão ver nos seus comentários.": "Choose the nickname other people will see on your comments.",
    "Seu apelido": "Your nickname", "Apelido": "Nickname", "Tenho 18 anos ou mais.": "I am 18 or older.", "Li e aceito a": "I have read and accept the", "e os": "and the", "Criar minha conta": "Create my account",
    "Terminar cadastro": "Finish sign-up", "Administração": "Administration", "Meus eventos": "My events", "Apagar minha conta": "Delete my account", "Carregando...": "Loading...",
    "Eventos em que eu vou": "Events I'm going to", "Eventos que me interessam": "Events I'm interested in", "Eventos em que eu comentei": "Events I commented on",
    "Você ainda não marcou \"eu vou\" em nenhum evento.": "You haven't marked \"I'm going\" on any event yet.", "Você ainda não comentou em nenhum evento.": "You haven't commented on any event yet.",
    "Tem nova data! Esse evento vai acontecer de novo.": "New date! This event is happening again.",
    "O apelido precisa ter de 2 a 40 letras.": "The nickname must be 2 to 40 characters.", "Marque as duas caixas para continuar.": "Tick both boxes to continue.",
    "Sem conexão. Tente de novo.": "No connection. Try again.", "Algo deu errado. Tente de novo em instantes.": "Something went wrong. Try again shortly.",
    "Perguntas e comentários do evento": "Event questions and comments", "Copiado": "Copied", "Copiar código": "Copy code",
    // eventos: titulos
    "Corrida Vai Bem, etapa Fortaleza": "Corrida Vai Bem, Fortaleza stage", "Maratona Cometa": "Cometa Marathon",
    "Santander Track&Field Run Series, etapa RioMar Fortaleza II": "Santander Track&Field Run Series, RioMar Fortaleza II stage",
    "3º Festival da Praia do Futuro, tema TerraMar": "3rd Praia do Futuro Festival, TerraMar theme",
    "9ª Corrida e Caminhada pelo Fim da Violência contra Mulheres e Meninas": "9th Run and Walk to End Violence Against Women and Girls",
    "Together Run, corrida solidária": "Together Run, charity run", "Soul Experience, 2ª edição: Circuito das Estações": "Soul Experience, 2nd edition: Circuito das Estações (Seasons Circuit)",
    "5º Treinão de Corrida JV Team e Jardins Open Mall": "5th JV Team and Jardins Open Mall Running Workout", "Circuito das Estações, etapa Verão 2026": "Circuito das Estações, Summer 2026 stage",
    "Giro d'Italia Ride Like a Pro, edição Fortaleza": "Giro d'Italia Ride Like a Pro, Fortaleza edition", "32ª Corrida Unifor": "32nd Unifor Run",
    "1ª Corrida e Caminhada da Imaculada": "1st Imaculada Run and Walk", "Corrida Assaí": "Assaí Run", "Raízes do Tempo, vivência de bem-estar na natureza": "Raízes do Tempo, a wellness experience in nature",
    "Corrida da Advocacia": "Lawyers' Run", "Yoga nas Alturas": "Yoga in the Heights", "Feira de orgânicos do Iguatemi": "Iguatemi organic market",
    "Yoga na Blue, aula gratuita de frente para o mar": "Yoga at Blue, free class facing the sea",
    // eventos: locais
    "Fortaleza, local no site da prova": "Fortaleza, venue on the race website", "Centro Administrativo Cambeba": "Cambeba Administrative Center", "Universidade de Fortaleza": "University of Fortaleza",
    "Centro Pastoral Imaculada Conceição": "Imaculada Conceição Pastoral Center", "Avenida Beira Mar": "Beira Mar Avenue", "Centro de Eventos do Ceará": "Ceará Events Center",
    "Beira Mar de Fortaleza": "Fortaleza's Beira Mar", "Rooftop do Hotel Gran Marquise": "Gran Marquise Hotel rooftop",
    "Iguatemi Fortaleza, perto da entrada das Lojas Americanas": "Iguatemi Fortaleza, near the Lojas Americanas entrance",
    // eventos: precos, links e horarios
    "Veja no site": "See website", "Adiado": "Postponed", "Esgotado": "Sold out", "Ver detalhes": "See details", "Ver e se inscrever": "See and sign up", "Ler a notícia": "Read the article",
    "Ver ingressos": "See tickets", "Ver no Sympla": "See on Sympla", "Ver a lista de corridas": "See the race list", "Ver no Instagram": "See on Instagram",
    "horário no site da prova": "time on the race website", "horário no site do evento": "time on the event website", "PCD e Kids no dia 5; 5 km e 10 km no dia 6": "Para and Kids on the 5th; 5 km and 10 km on the 6th",
    "Arte oficial do Soul Experience": "Official Soul Experience artwork",
    "Botão “Fale com o produtor”, na página do evento": "“Contact the organizer” button on the event page",
    "Unifor, Divisão de Atividades Desportivas": "Unifor, Sports Activities Division", "Federação de Triathlon do Estado do Ceará (FETRIECE)": "Ceará State Triathlon Federation (FETRIECE)",
    // eventos: descricoes
    "Percursos de 2 km, 4 km e 10 km. Local, horário e valores no site da prova.": "Routes of 2 km, 4 km and 10 km. Venue, time and prices on the race website.",
    "Percursos de 1 km a 42 km. Local, horário e valores no site da prova.": "Routes from 1 km to 42 km. Venue, time and prices on the race website.",
    "Retirada do kit de 12 a 14 de novembro, das 10h às 22h, na loja Track&Field do shopping.": "Kit pickup from November 12 to 14, 10am to 10pm, at the mall's Track&Field store.",
    "Programação voltada à gastronomia, cultura e turismo local. Atrações e horários ainda não aparecem na fonte.": "Programming focused on food, culture and local tourism. Attractions and times are not yet listed at the source.",
    "Percursos de 5 km, 10 km e 21 km, além da corrida kids. Local, horário e valores no site da prova.": "Routes of 5 km, 10 km and 21 km, plus a kids' run. Venue, time and prices on the race website.",
    "Percursos de 3 km, 5 km e 10 km. Local, horário e valores no site da prova.": "Routes of 3 km, 5 km and 10 km. Venue, time and prices on the race website.",
    "Percursos de 3 km e 5 km, organizada pela ADRA Ceará. Cada lote inclui 2 kg de alimento não perecível.": "Routes of 3 km and 5 km, organized by ADRA Ceará. Each batch includes 2 kg of non-perishable food.",
    "Uma manhã de bem-estar com circuito de atividade física. Ingressos limitados. Evento da Vivasso.": "A wellness morning with a physical activity circuit. Limited tickets. A Vivasso event.",
    "Percursos de 3 km, 6 km e 10 km. Local, horário e valores no site da prova.": "Routes of 3 km, 6 km and 10 km. Venue, time and prices on the race website.",
    "Corrida de rua com percursos de 5 km e 10 km.": "Street run with routes of 5 km and 10 km.",
    "Pedal com percursos de 50 km e 90 km. Local, horário e valores no site do evento.": "Cycling ride with routes of 50 km and 90 km. Venue, time and prices on the event website.",
    "Homenageia os 300 anos de Fortaleza. Horários e valores no site da prova.": "Honors Fortaleza's 300th anniversary. Times and prices on the race website.",
    "Percursos de 3 km e 5 km. Local, horário e valores no site da prova.": "Routes of 3 km and 5 km. Venue, time and prices on the race website.",
    "A página do evento informa que ele foi adiado pelo organizador. Nova data ainda não divulgada. Percursos previstos de 3 km, 5 km, 10 km e 15 km.": "The event page says it was postponed by the organizer. New date not yet announced. Planned routes of 3 km, 5 km, 10 km and 15 km.",
    "Corrida de 5 km e caminhada de 3 km, da Federação de Triathlon do Ceará. Inscrições encerradas em 15 de novembro.": "5 km run and 3 km walk, by the Ceará Triathlon Federation. Registration closed on November 15.",
    "Corrida de 2 km ou 4 km com os pés na areia. O ingresso solidário inclui 1 lata de leite. O organizador diz que mais detalhes sairão em breve.": "2 km or 4 km run barefoot on the sand. The charity ticket includes 1 can of milk. The organizer says more details are coming soon.",
    "Percursos de 5 km e 10 km. Inscrições esgotadas segundo a lista de corridas do Viver Fortal.": "Routes of 5 km and 10 km. Registration sold out according to Viver Fortal's race list.",
    "Percursos de 5 km, 10 km e 15 km.": "Routes of 5 km, 10 km and 15 km.",
    "Yoga na natureza, lanche, trilha guiada e música ao vivo em volta da fogueira. Não precisa de experiência com yoga ou trilha.": "Yoga in nature, a snack, a guided trail and live music around the bonfire. No yoga or hiking experience needed.",
    "Percursos PCD, 3 km, 5 km e 10 km.": "Para routes, 3 km, 5 km and 10 km.", "Percursos de 2,5 km, 5 km e 10 km.": "Routes of 2.5 km, 5 km and 10 km.",
    "Meditações guiadas, prática de yoga acessível e reflexões. O ingresso inclui água de coco, 20% de desconto no SPA e um souvenir.": "Guided meditations, accessible yoga practice and reflections. The ticket includes coconut water, 20% off at the SPA and a souvenir.",
    "Verduras, frutas e legumes cultivados sem agrotóxicos, segundo o shopping.": "Vegetables, fruit and greens grown without pesticides, according to the mall.",
    "Aula no terraço, com vagas limitadas. Confirme horário e inscrição no Instagram @dharmayogapro antes de ir.": "Class on the terrace, limited spots. Confirm the time and sign-up on Instagram @dharmayogapro before going."
  };

  var MES = { janeiro: "January", fevereiro: "February", "março": "March", abril: "April", maio: "May", junho: "June", julho: "July", agosto: "August", setembro: "September", outubro: "October", novembro: "November", dezembro: "December" };
  var MES3 = { jan: "Jan", fev: "Feb", mar: "Mar", abr: "Apr", mai: "May", jun: "Jun", jul: "Jul", ago: "Aug", set: "Sep", out: "Oct", nov: "Nov", dez: "Dec" };
  var DIA = { domingo: "Sunday", "segunda-feira": "Monday", "terça-feira": "Tuesday", "quarta-feira": "Wednesday", "quinta-feira": "Thursday", "sexta-feira": "Friday", "sábado": "Saturday" };
  var DIA3 = { Dom: "Sun", Seg: "Mon", Ter: "Tue", Qua: "Wed", Qui: "Thu", Sex: "Fri", "Sáb": "Sat" };
  var MESRX = "(janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)";
  function mes(m) { m = m.toLowerCase(); return MES[m] || MES3[m] || m; }
  function cap(s) { return s.charAt(0).toUpperCase() + s.slice(1); }

  // palavras permitidas em textos de horario (para converter 17h30 em 5:30pm)
  var HORA_PALAVRAS = { "das": "from", "às": "to", "a": "to", "e": "and", "largada": "start at", "largadas": "starts at", "concentração": "assembly at", "todo": "every", "sábado": "Saturday", "sábados": "Saturdays", "quartas": "Wednesdays", "domingos": "Sundays", "de": "", "até": "until", "(21": "(21", "km)": "km)" };
  function hora(h, m) {
    h = +h; if (h === 12 && !m) return "noon";
    var ap = h >= 12 && h < 24 ? "pm" : "am"; return (h % 12 || 12) + (m ? ":" + m : "") + ap;
  }
  function traduzHorario(s) {
    if (!/\d{1,2}h/.test(s) || s.length > 90) return null;
    var partes = s.split(/(\s+|,)/), saida = [], i, p, m, anterior = "";
    for (i = 0; i < partes.length; i++) {
      p = partes[i];
      if (!p || /^\s+$/.test(p) || p === ",") { saida.push(p); continue; }
      if ((m = /^(\d{1,2})h(\d{2})?(\)?)$/.exec(p))) { saida.push(hora(m[1], m[2]) + m[3]); continue; }
      if ((m = /^\((\d{1,2})h(\d{2})?$/.exec(p))) { saida.push("(" + hora(m[1], m[2])); continue; }
      if (/^\d+$/.test(p) || /^km\)?$/.test(p) || /^\(\d+$/.test(p)) { saida.push(p); continue; }
      if (Object.prototype.hasOwnProperty.call(HORA_PALAVRAS, p.toLowerCase())) {
        var w = HORA_PALAVRAS[p.toLowerCase()];
        // "às" depois de "das 6h" vira "to"; "às" depois de palavras como largada vira parte da frase
        if (p.toLowerCase() === "às" && /^(largada|largadas|concentração)$/i.test(anterior)) w = "";
        if (p.toLowerCase() === "às" && /^(quartas|sábados|domingos)$/i.test(anterior)) w = "at";
        saida.push(w); anterior = p; continue;
      }
      return null;
    }
    return saida.join("").replace(/\s{2,}/g, " ").replace(/\s+,/g, ",").trim();
  }

  var REGRAS = [
    function (s) { var m = /^(\d+) pessoas vão$/.exec(s); return m ? m[1] + " people going" : null; },
    function (s) { var m = /^(?:(domingo|segunda-feira|terça-feira|quarta-feira|quinta-feira|sexta-feira|sábado), )?(\d{1,2}) de (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro|jan|fev|mar|abr|mai|jun|jul|ago|set|out|nov|dez)(?: de (\d{4}))?$/i.exec(s); if (!m) return null; return (m[1] ? cap(DIA[m[1].toLowerCase()]) + ", " : "") + mes(m[3]) + " " + m[2] + (m[4] ? ", " + m[4] : ""); },
    function (s) { var m = new RegExp("^[Aa]té (\\d{1,2}) de " + MESRX + "$").exec(s); return m ? "Until " + mes(m[2]) + " " + m[1] : null; },
    function (s) { var m = new RegExp("^de (\\d{1,2}) de " + MESRX + " a (\\d{1,2}) de " + MESRX + "$").exec(s); return m ? "from " + mes(m[2]) + " " + m[1] + " to " + mes(m[4]) + " " + m[3] : null; },
    function (s) { var m = new RegExp("^" + MESRX + " de (\\d{4})$", "i").exec(s); return m ? mes(m[1]) + " " + m[2] : null; },
    function (s) { var m = /^evento(s)? em (janeiro|fevereiro|março|abril|maio|junho|julho|agosto|setembro|outubro|novembro|dezembro)$/.exec(s); return m ? (m[1] ? "events" : "event") + " in " + MES[m[2]] : null; },
    function (s) { var m = /^evento(s)? nos próximos 7 dias$/.exec(s); return m ? (m[1] ? "events" : "event") + " in the next 7 days" : null; },
    function (s) { var m = /^evento(s)? grátis$/.exec(s); return m ? (m[1] ? "free events" : "free event") : null; },
    function (s) { var m = /^evento(s)? até R\$ 100$/.exec(s); return m ? (m[1] ? "events" : "event") + " up to R$ 100" : null; },
    function (s) { var m = /^(\d+) fotos no total\. Aqui vai uma amostra\. Toque para ampliar\.$/.exec(s); return m ? m[1] + " photos in total. Here is a sample. Tap to enlarge." : null; },
    function (s) { var m = /^Ampliar foto (\d+) do (.+)$/.exec(s); return m ? "Enlarge photo " + m[1] + " of " + m[2] : null; },
    function (s) { var m = /^Foto do (.+)$/.exec(s); return m ? "Photo of " + m[1] : null; },
    function (s) { var m = /^A partir de (R\$ .+)$/.exec(s); return m ? "From " + m[1] : null; },
    function (s) { var m = /^Divulgação, via (.+)$/.exec(s); return m ? "Promotional image, via " + m[1] : null; },
    function (s) { var m = /^(\d+) eventos aqui no calendário$/.exec(s); return m ? m[1] + " events here on the calendar" : null; },
    function (s) { var m = /^Percurso(?: (.+))?$/.exec(s); return m ? "Route" + (m[1] ? " " + m[1] : "") : null; },
    function (s) { return DIA3[s] ? DIA3[s] : (/^(dom|seg|ter|qua|qui|sex|sáb)$/i.test(s) ? ({ dom: "Sun", seg: "Mon", ter: "Tue", qua: "Wed", qui: "Thu", sex: "Fri", "sáb": "Sat" })[s.toLowerCase()] : null); },
    function (s) { return MES3[s] && s.length === 3 ? MES3[s] : null; },
    traduzHorario
  ];

  function tr(s) {
    var k = s.replace(/\s+/g, " ").trim();
    if (!k) return null;
    if (Object.prototype.hasOwnProperty.call(D, k)) return D[k];
    var i, r;
    for (i = 0; i < REGRAS.length; i++) { r = REGRAS[i](k); if (r) return r; }
    if (k.indexOf(" · ") > -1) {
      var partes = k.split(" · "), mudou = false;
      var out = partes.map(function (p) { var t = tr(p); if (t) { mudou = true; return t; } return p; });
      return mudou ? out.join(" · ") : null;
    }
    return null;
  }

  var ATTRS = ["aria-label", "title", "alt", "placeholder"];
  function trAttrs(el) {
    var i, v, t;
    for (i = 0; i < ATTRS.length; i++) {
      v = el.getAttribute && el.getAttribute(ATTRS[i]);
      if (v) { t = tr(v); if (t && t !== v) el.setAttribute(ATTRS[i], t); }
    }
  }
  function trTexto(n) {
    var v = n.nodeValue, t = tr(v);
    if (t && t !== v.trim()) {
      var ini = /^\s*/.exec(v)[0], fim = /\s*$/.exec(v)[0];
      n.nodeValue = ini + t + fim;
    }
  }
  function varre(raiz) {
    if (raiz.nodeType === 3) { trTexto(raiz); return; }
    if (raiz.nodeType !== 1) return;
    if (/^(SCRIPT|STYLE|NOSCRIPT|TEXTAREA)$/.test(raiz.tagName)) return;
    trAttrs(raiz);
    var w = document.createTreeWalker(raiz, NodeFilter.SHOW_ELEMENT | NodeFilter.SHOW_TEXT, null), n;
    while ((n = w.nextNode())) {
      if (n.nodeType === 3) { if (!/^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.parentNode.tagName)) trTexto(n); }
      else trAttrs(n);
    }
  }
  function linksWhats() {
    var msg = encodeURIComponent("Hi! I'm on the Vivasso website and need to talk to someone.");
    Array.prototype.forEach.call(document.querySelectorAll('a[href*="wa.me/"]'), function (a) {
      var h = a.getAttribute("href"); if (h.indexOf("text=") > -1 && !/Vivasso%20website/.test(h)) a.setAttribute("href", h.replace(/text=[^&]*/, "text=" + msg));
    });
  }
  function tudo() {
    if (document.title) { var t = document.title.replace(/^Calendário/, "Calendar").replace(/^Entrar/, "Sign in"); if (t !== document.title) document.title = t; }
    document.documentElement.lang = "en";
    varre(document.body); linksWhats();
  }

  var fila = false, pendentes = [];
  var obs = new MutationObserver(function (lista) {
    pendentes = pendentes.concat(lista);
    if (fila) return; fila = true;
    setTimeout(function () {
      fila = false;
      var vez = pendentes; pendentes = [];
      vez.forEach(function (m) {
        if (m.type === "characterData") trTexto(m.target);
        else if (m.type === "childList") Array.prototype.forEach.call(m.addedNodes, varre);
        else if (m.type === "attributes") trAttrs(m.target);
      });
      linksWhats();
    }, 30);
  });
  function inicia() {
    tudo();
    obs.observe(document.body, { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ATTRS });
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", inicia); else inicia();
})();
