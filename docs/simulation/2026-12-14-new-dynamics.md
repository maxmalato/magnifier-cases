# Simulação: Nova dinâmica (Etapa 7)

10000 mistérios por nível e por bot, sementes 1 a 10000 (magnifier-cases/engine).

## Taxa de vitória

| Nível | Ideal | Casual | Aleatório | Ideal − aleatório | Metas (ideal / casual) |
| --- | --- | --- | --- | --- | --- |
| apprentice | 99.4% (99.3%–99.6%) | 96.7% (96.3%–97.0%) | 73.3% (72.4%–74.1%) | 26.2% | ≥ 98.0% / 80.0%–90.0% |
| investigator | 93.9% (93.4%–94.3%) | 87.8% (87.2%–88.4%) | 50.0% (49.1%–51.0%) | 43.9% | ≥ 90.0% / 60.0%–75.0% |
| expert | 84.9% (84.2%–85.6%) | 79.5% (78.7%–80.3%) | 54.6% (53.7%–55.6%) | 30.3% | ≥ 75.0% / 40.0%–55.0% |
| legend | 59.2% (58.2%–60.1%) | 50.4% (49.4%–51.3%) | 28.8% (27.9%–29.7%) | 30.4% | ≥ 55.0% / 20.0%–35.0% |

Meta da diferença ideal − aleatório: ≥ 25.0%.

## Partidas

| Nível | Bot | Ações usadas | Horário médio da vitória | Vitória | Tempo (ações) | Tempo (acusação) | Acusações esgotadas | Acusações erradas | Cartas abertas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| apprentice | ideal | 5.85 | 15:25 | 9943 | 0 | 57 | 0 | 3.28 | 2.46 |
| apprentice | casual | 6.09 | 15:28 | 9668 | 0 | 332 | 0 | 2.45 | 2.98 |
| apprentice | random | 8.78 | 16:29 | 7327 | 0 | 2673 | 0 | 0.53 | 5.44 |
| investigator | ideal | 6.15 | 15:57 | 9388 | 0 | 612 | 0 | 2.09 | 3.85 |
| investigator | casual | 6.58 | 16:03 | 8781 | 0 | 1219 | 0 | 1.71 | 4.14 |
| investigator | random | 8.89 | 16:53 | 5003 | 0 | 4997 | 0 | 0.63 | 5.41 |
| expert | ideal | 9.00 | 15:39 | 8490 | 0 | 1510 | 0 | 0.67 | 7.13 |
| expert | casual | 9.30 | 15:42 | 7955 | 0 | 1841 | 204 | 0.81 | 6.77 |
| expert | random | 11.41 | 16:33 | 5465 | 0 | 4535 | 0 | 0.59 | 7.01 |
| legend | ideal | 9.47 | 16:42 | 5919 | 0 | 4081 | 0 | 0.52 | 8.55 |
| legend | casual | 9.45 | 16:36 | 5037 | 0 | 4211 | 752 | 0.70 | 7.44 |
| legend | random | 10.49 | 17:07 | 2879 | 0 | 7121 | 0 | 0.73 | 6.32 |

## Gerador

| Nível | Mistérios | Falhas | Tentativas por mistério | Custo mínimo médio | Folga (distribuição) | Tempo médio (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| apprentice | 10000 | 0 | 3.38 | 5.56 | 3: 2.8%, 4: 11.4%, 5: 34.9%, 6: 41.2%, 7: 9.7% | 0.084 |
| investigator | 10000 | 0 | 2.45 | 5.53 | 2: 3.2%, 3: 11.7%, 4: 32.6%, 5: 40.3%, 6: 12.2% | 0.070 |
| expert | 10000 | 0 | 1.65 | 5.51 | 3: 0.1%, 4: 0.8%, 5: 3.6%, 6: 11.6%, 7: 29.2%, 8: 38.6%, 9: 16.0% | 0.063 |
| legend | 10000 | 0 | 1.40 | 5.38 | 0: 0.0%, 1: 0.1%, 2: 0.6%, 3: 3.3%, 4: 10.5%, 5: 25.3%, 6: 38.7%, 7: 21.4% | 0.074 |

## Metas

- Aviso — **apprentice:** bot casual 96.7% (meta: 80.0%–90.0%)
- Aviso — **investigator:** bot casual 87.8% (meta: 60.0%–75.0%)
- Aviso — **expert:** bot casual 79.5% (meta: 40.0%–55.0%)
- Aviso — **legend:** bot casual 50.4% (meta: 20.0%–35.0%)

A faixa do bot casual é só aviso até ele ser calibrado com partidas reais (Etapa 8).
