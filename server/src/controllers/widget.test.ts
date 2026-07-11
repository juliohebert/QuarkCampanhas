import { test, describe } from 'node:test'
import assert from 'node:assert/strict'
import {
  avaliarReexibicaoPorDias,
  campanhaElegivelPorBloqueios,
  fonteReferenciaReexibicao,
  isAlwaysShowUser,
  passaSegmentacao,
  validarFeedbackBasico,
  validarObservacaoFeedback,
} from './widget'

const DIA_MS = 86_400_000
const AGORA = new Date('2026-07-10T12:00:00Z')

function diasAtras(dias: number): Date {
  return new Date(AGORA.getTime() - dias * DIA_MS)
}

const SEM_SEGMENTACAO = {
  segmentar_cliente_ids: [],
  segmentar_unidade_ids: [],
  segmentar_perfis: [],
  segmentar_usuario_tipos: [],
  segmentar_estados: [],
}

describe('passaSegmentacao', () => {
  test('sem segmentação permite', () => {
    assert.equal(passaSegmentacao(SEM_SEGMENTACAO, {}), true)
  })

  const casos = [
    ['cliente', 'segmentar_cliente_ids', 'cliente_id'],
    ['unidade', 'segmentar_unidade_ids', 'unidade_id'],
    ['perfil', 'segmentar_perfis', 'perfil'],
    ['usuario_tipo', 'segmentar_usuario_tipos', 'usuario_tipo'],
    ['estado', 'segmentar_estados', 'estado'],
  ] as const

  for (const [nome, campoCampanha, campoContexto] of casos) {
    test(`${nome} permitido permite`, () => {
      const campanha = { ...SEM_SEGMENTACAO, [campoCampanha]: ['permitido'] }
      assert.equal(passaSegmentacao(campanha, { [campoContexto]: 'permitido' }), true)
    })

    test(`${nome} diferente bloqueia`, () => {
      const campanha = { ...SEM_SEGMENTACAO, [campoCampanha]: ['permitido'] }
      assert.equal(passaSegmentacao(campanha, { [campoContexto]: 'outro' }), false)
    })
  }

  test('múltiplos critérios combinados exigem que todos correspondam', () => {
    const campanha = {
      segmentar_cliente_ids: ['c1'],
      segmentar_unidade_ids: ['u1'],
      segmentar_perfis: ['admin'],
      segmentar_usuario_tipos: ['gestor'],
      segmentar_estados: ['SP'],
    }
    assert.equal(passaSegmentacao(campanha, {
      cliente_id: 'c1', unidade_id: 'u1', perfil: 'admin', usuario_tipo: 'gestor', estado: 'SP',
    }), true)
    assert.equal(passaSegmentacao(campanha, {
      cliente_id: 'c1', unidade_id: 'u1', perfil: 'admin', usuario_tipo: 'gestor', estado: 'RJ',
    }), false)
  })
})

describe('always-show e precedência dos bloqueios', () => {
  test('reconhece usuário configurado e ignora espaços e entradas vazias', () => {
    assert.equal(isAlwaysShowUser('u2', ' u1, ,u2, u3 '), true)
    assert.equal(isAlwaysShowUser('outro', 'u1,u2,u3'), false)
  })

  test('lê USERPULSE_ALWAYS_SHOW_USER_IDS quando a lista não é informada', () => {
    const anterior = process.env.USERPULSE_ALWAYS_SHOW_USER_IDS
    try {
      process.env.USERPULSE_ALWAYS_SHOW_USER_IDS = 'usuario-env'
      assert.equal(isAlwaysShowUser('usuario-env'), true)
    } finally {
      if (anterior === undefined) delete process.env.USERPULSE_ALWAYS_SHOW_USER_IDS
      else process.env.USERPULSE_ALWAYS_SHOW_USER_IDS = anterior
    }
  })

  test('always-show ignora histórico comum', () => {
    assert.equal(campanhaElegivelPorBloqueios(true, false, true), true)
  })

  test('always-show não ignora conclusão global', () => {
    assert.equal(campanhaElegivelPorBloqueios(true, true, false), false)
  })
})

describe('validação pura de feedback', () => {
  test('aceita nota 0', () => {
    assert.deepEqual(validarFeedbackBasico({ campanha_id: 'c1', usuario_id: 'u1', nota: 0 }), { valido: true, nota: 0 })
  })

  test('aceita nota 10', () => {
    assert.deepEqual(validarFeedbackBasico({ campanha_id: 'c1', usuario_id: 'u1', nota: 10 }), { valido: true, nota: 10 })
  })

  for (const nota of [-1, 11, 1.5]) {
    test(`rejeita nota fora da faixa inteira: ${nota}`, () => {
      const resultado = validarFeedbackBasico({ campanha_id: 'c1', usuario_id: 'u1', nota })
      assert.equal(resultado.valido, false)
    })
  }

  test('rejeita usuario_id ausente', () => {
    const resultado = validarFeedbackBasico({ campanha_id: 'c1', nota: 5 })
    assert.deepEqual(resultado, { valido: false, erro: 'usuario_id é obrigatório.' })
  })

  test('rejeita observação obrigatória vazia', () => {
    assert.equal(validarObservacaoFeedback(true, '   '), 'Observação é obrigatória para esta campanha.')
  })

  test('aceita observação preenchida ou opcional', () => {
    assert.equal(validarObservacaoFeedback(true, 'detalhes'), null)
    assert.equal(validarObservacaoFeedback(false, ''), null)
  })
})

describe('fonteReferenciaReexibicao', () => {
  test('campanha com feedback habilitado usa feedback como referência', () => {
    const fonte = fonteReferenciaReexibicao({ exige_confirmacao_leitura: false, feedback_habilitado: true })
    assert.equal(fonte, 'feedback')
  })

  test('campanha que exige confirmação de leitura usa confirmação como referência', () => {
    const fonte = fonteReferenciaReexibicao({ exige_confirmacao_leitura: true, feedback_habilitado: true })
    assert.equal(fonte, 'confirmacao')
  })

  test('campanha sem feedback e sem confirmação cai no fallback de visualização', () => {
    const fonte = fonteReferenciaReexibicao({ exige_confirmacao_leitura: false, feedback_habilitado: false })
    assert.equal(fonte, 'visualizacao')
  })
})

describe('avaliarReexibicaoPorDias — campanha com resposta/NPS (fonte "feedback")', () => {
  test('último feedback hoje bloqueia', () => {
    const r = avaliarReexibicaoPorDias(60, diasAtras(0), AGORA, 'feedback')
    assert.equal(r.bloqueado, true)
  })

  test('último feedback há 59 dias bloqueia', () => {
    const r = avaliarReexibicaoPorDias(60, diasAtras(59), AGORA, 'feedback')
    assert.equal(r.bloqueado, true)
  })

  test('último feedback há 60 dias libera', () => {
    const r = avaliarReexibicaoPorDias(60, diasAtras(60), AGORA, 'feedback')
    assert.equal(r.bloqueado, false)
  })

  test('sem feedback (referência nula) libera, mesmo com visualização recente ignorada pelo caller', () => {
    // O caller só resolve `referencia` a partir da tabela de feedback quando fonte === 'feedback';
    // uma visualização recente nunca chega até aqui como referência.
    const r = avaliarReexibicaoPorDias(60, null, AGORA, 'feedback')
    assert.equal(r.bloqueado, false)
  })
})

describe('avaliarReexibicaoPorDias — campanha com confirmação de leitura (fonte "confirmacao")', () => {
  test('última confirmação dentro do prazo bloqueia', () => {
    const r = avaliarReexibicaoPorDias(30, diasAtras(10), AGORA, 'confirmacao')
    assert.equal(r.bloqueado, true)
  })

  test('última confirmação fora do prazo libera', () => {
    const r = avaliarReexibicaoPorDias(30, diasAtras(31), AGORA, 'confirmacao')
    assert.equal(r.bloqueado, false)
  })

  test('sem confirmação (referência nula) libera — visualização não deve ser referência', () => {
    const r = avaliarReexibicaoPorDias(30, null, AGORA, 'confirmacao')
    assert.equal(r.bloqueado, false)
  })
})

describe('avaliarReexibicaoPorDias — campanha informativa, sem feedback e sem confirmação (fonte "visualizacao")', () => {
  test('última visualização dentro do prazo bloqueia', () => {
    const r = avaliarReexibicaoPorDias(15, diasAtras(5), AGORA, 'visualizacao')
    assert.equal(r.bloqueado, true)
  })

  test('última visualização fora do prazo libera', () => {
    const r = avaliarReexibicaoPorDias(15, diasAtras(15), AGORA, 'visualizacao')
    assert.equal(r.bloqueado, false)
  })
})

describe('avaliarReexibicaoPorDias — reexibir_apos_dias null, 0 ou negativo', () => {
  test('null sempre libera, mesmo com resposta hoje', () => {
    const r = avaliarReexibicaoPorDias(null, diasAtras(0), AGORA, 'feedback')
    assert.equal(r.bloqueado, false)
  })

  test('0 sempre libera', () => {
    const r = avaliarReexibicaoPorDias(0, diasAtras(0), AGORA, 'feedback')
    assert.equal(r.bloqueado, false)
  })

  test('negativo sempre libera', () => {
    const r = avaliarReexibicaoPorDias(-5, diasAtras(0), AGORA, 'feedback')
    assert.equal(r.bloqueado, false)
  })
})
