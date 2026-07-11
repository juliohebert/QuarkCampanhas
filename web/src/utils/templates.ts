export interface CampanhaTemplate {
  id: string
  label: string
  icon: string
  descricaoBreve: string
  fields: {
    tipo: string
    titulo: string
    subtitulo: string
    descricao: string
    texto_botao: string
    url_botao: string
    pergunta_feedback: string
    feedback_habilitado: boolean
    categoria: string
  }
}

export const TEMPLATES: CampanhaTemplate[] = [
  {
    id: 'novidade',
    label: 'Novidade',
    icon: 'new_releases',
    descricaoBreve: 'Anuncie um novo recurso',
    fields: {
      tipo: 'comunicado',
      titulo: 'Novidade: [recurso] já disponível',
      subtitulo: 'Confira o que chegou de novo para você',
      descricao:
        'Temos uma novidade que vai facilitar o seu dia a dia!\n\nAgora você pode [descreva o recurso]. Acesse agora mesmo e explore todas as possibilidades.',
      texto_botao: 'Conhecer agora',
      url_botao: '',
      pergunta_feedback: 'O que você achou dessa novidade?',
      feedback_habilitado: true,
      categoria: 'Novidade',
    },
  },
  {
    id: 'comunicado',
    label: 'Comunicado',
    icon: 'campaign',
    descricaoBreve: 'Informe toda a base',
    fields: {
      tipo: 'comunicado',
      titulo: 'Comunicado importante',
      subtitulo: 'Informação para todos os usuários',
      descricao:
        'Gostaríamos de informar que [descreva o comunicado].\n\nEsta mudança entra em vigor em [data]. Em caso de dúvidas, entre em contato com o suporte.',
      texto_botao: '',
      url_botao: '',
      pergunta_feedback: 'Você entendeu este comunicado?',
      feedback_habilitado: false,
      categoria: 'Comunicado',
    },
  },
  {
    id: 'pesquisa',
    label: 'Pesquisa',
    icon: 'quiz',
    descricaoBreve: 'Colete feedback estruturado',
    fields: {
      tipo: 'pesquisa',
      titulo: 'Sua opinião é importante',
      subtitulo: 'Responda nossa pesquisa rápida',
      descricao:
        'Queremos entender melhor a sua experiência. Esta pesquisa leva menos de 1 minuto e nos ajuda a melhorar continuamente.',
      texto_botao: '',
      url_botao: '',
      pergunta_feedback: 'Como você avalia sua experiência com o sistema?',
      feedback_habilitado: true,
      categoria: 'Pesquisa',
    },
  },
]
