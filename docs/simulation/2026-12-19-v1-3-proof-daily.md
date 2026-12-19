# Simulação: v1.3: prova do caso e desafio do dia (10.000 mistérios por nível e bot; 365 datas)

10000 mistérios por nível e por bot, sementes 1 a 10000 (magnifier-cases/engine).

## Taxa de vitória

| Nível | Ideal | Casual | Aleatório | Ideal − aleatório | Metas (ideal / casual) |
| --- | --- | --- | --- | --- | --- |
| apprentice | 99.5% (99.4%–99.6%) | 97.5% (97.2%–97.8%) | 63.5% (62.6%–64.5%) | 36.0% | ≥ 98.0% / 80.0%–90.0% |
| investigator | 92.0% (91.5%–92.5%) | 87.4% (86.7%–88.0%) | 38.7% (37.7%–39.6%) | 53.3% | ≥ 90.0% / 60.0%–75.0% |
| expert | 88.1% (87.5%–88.8%) | 81.2% (80.5%–82.0%) | 43.3% (42.3%–44.2%) | 44.9% | ≥ 75.0% / 40.0%–55.0% |
| legend | 62.0% (61.1%–63.0%) | 49.5% (48.6%–50.5%) | 20.5% (19.7%–21.3%) | 41.5% | ≥ 55.0% / 20.0%–35.0% |

Meta da diferença ideal − aleatório: ≥ 25.0%.

## Partidas

| Nível | Bot | Ações usadas | Horário médio da vitória | Vitória | Tempo (ações) | Tempo (acusação) | Acusações esgotadas | Acusações erradas | Cartas abertas |
| --- | --- | --- | --- | --- | --- | --- | --- | --- | --- |
| apprentice | ideal | 5.75 | 15:22 | 9952 | 0 | 48 | 0 | 2.72 | 2.99 |
| apprentice | casual | 5.96 | 15:25 | 9751 | 8 | 241 | 0 | 2.14 | 3.42 |
| apprentice | random | 9.14 | 16:32 | 6354 | 316 | 3330 | 0 | 0.55 | 6.09 |
| investigator | ideal | 6.40 | 16:03 | 9200 | 0 | 800 | 0 | 1.92 | 4.39 |
| investigator | casual | 6.69 | 16:06 | 8735 | 16 | 1249 | 0 | 1.54 | 4.71 |
| investigator | random | 9.22 | 17:00 | 3869 | 384 | 5747 | 0 | 0.67 | 6.07 |
| expert | ideal | 8.75 | 15:35 | 8814 | 0 | 1186 | 0 | 0.63 | 7.49 |
| expert | casual | 9.27 | 15:44 | 8123 | 11 | 1593 | 273 | 0.83 | 7.23 |
| expert | random | 11.86 | 16:41 | 4326 | 371 | 5303 | 0 | 0.63 | 7.89 |
| legend | ideal | 9.44 | 16:44 | 6203 | 0 | 3797 | 0 | 0.52 | 8.59 |
| legend | casual | 9.56 | 16:40 | 4953 | 17 | 4350 | 680 | 0.70 | 7.84 |
| legend | random | 10.67 | 17:11 | 2052 | 464 | 7484 | 0 | 0.76 | 6.97 |

## Enigmas

- apprentice: 27.1% das pistas atrás de enigmas são do caminho mais curto.
- investigator: 22.4% das pistas atrás de enigmas são do caminho mais curto.
- expert: 10.8% das pistas atrás de enigmas são do caminho mais curto.
- legend: 6.8% das pistas atrás de enigmas são do caminho mais curto.

| Nível | Bot | Partidas com enigma | Resolvidos por partida | Pulados por partida | Pulados (dos abertos) | Tentativas erradas por partida |
| --- | --- | --- | --- | --- | --- | --- |
| apprentice | ideal | 4.1% | 0.04 | 0.00 | 0.0% | 0.00 |
| apprentice | casual | 6.0% | 0.05 | 0.01 | 24.7% | 0.03 |
| apprentice | random | 40.8% | 0.00 | 0.41 | 100.0% | 0.00 |
| investigator | ideal | 7.2% | 0.07 | 0.00 | 0.0% | 0.00 |
| investigator | casual | 8.0% | 0.06 | 0.02 | 22.1% | 0.04 |
| investigator | random | 34.4% | 0.00 | 0.34 | 100.0% | 0.00 |
| expert | ideal | 7.4% | 0.08 | 0.00 | 0.0% | 0.00 |
| expert | casual | 9.7% | 0.07 | 0.02 | 23.9% | 0.05 |
| expert | random | 45.0% | 0.00 | 0.49 | 100.0% | 0.00 |
| legend | ideal | 5.3% | 0.05 | 0.00 | 0.0% | 0.00 |
| legend | casual | 10.3% | 0.08 | 0.03 | 24.5% | 0.05 |
| legend | random | 41.7% | 0.00 | 0.45 | 100.0% | 0.00 |

## Prova do caso

Entre as vitórias: com o selo "Caso provado" e com evidência na maleta para provar.

| Nível | Bot | Vitórias com selo | Vitórias em que dava para provar |
| --- | --- | --- | --- |
| apprentice | ideal | 9.8% | 9.8% |
| apprentice | casual | 8.9% | 17.6% |
| apprentice | random | 0.0% | 61.4% |
| investigator | ideal | 23.4% | 23.4% |
| investigator | casual | 13.3% | 26.2% |
| investigator | random | 0.0% | 48.8% |
| expert | ideal | 42.4% | 42.4% |
| expert | casual | 20.3% | 40.0% |
| expert | random | 0.0% | 51.0% |
| legend | ideal | 49.1% | 49.1% |
| legend | casual | 21.9% | 45.1% |
| legend | random | 0.0% | 48.3% |

## Gerador

| Nível | Mistérios | Falhas | Tentativas por mistério | Custo mínimo médio | Folga (distribuição) | Tempo médio (ms) |
| --- | --- | --- | --- | --- | --- | --- |
| apprentice | 10000 | 0 | 1.92 | 4.93 | 3: 1.8%, 4: 8.9%, 5: 20.8%, 6: 17.6%, 7: 50.8% | 0.092 |
| investigator | 10000 | 0 | 1.61 | 5.11 | 2: 3.3%, 3: 11.5%, 4: 22.4%, 5: 18.2%, 6: 44.7% | 0.097 |
| expert | 10000 | 0 | 1.44 | 5.04 | 2: 0.1%, 3: 0.2%, 4: 0.9%, 5: 3.0%, 6: 9.0%, 7: 17.6%, 8: 23.4%, 9: 45.7% | 0.126 |
| legend | 10000 | 0 | 1.38 | 5.04 | 0: 0.1%, 1: 0.3%, 2: 1.1%, 3: 3.0%, 4: 8.0%, 5: 17.7%, 6: 24.1%, 7: 45.7% | 0.161 |

## Desafio do dia

365 datas por nível, de 2026-12-19 a 2027-12-18, com `dailySeed(data, nível)`.

| Nível | Sem mistério | Sem solução única | Folga abaixo | Repetidos | Geração média (ms) | Geração máxima (ms) | Vitória do ideal |
| --- | --- | --- | --- | --- | --- | --- | --- |
| apprentice | 0 | 0 | 0 | 0 | 0.098 | 0.50 | 99.7% |
| investigator | 0 | 0 | 0 | 0 | 0.116 | 0.62 | 91.2% |
| expert | 0 | 0 | 0 | 0 | 0.148 | 0.56 | 90.7% |
| legend | 0 | 0 | 0 | 0 | 0.191 | 0.46 | 63.8% |

## Metas

- Aviso — **apprentice:** bot casual 97.5% (meta: 80.0%–90.0%)
- Aviso — **investigator:** bot casual 87.4% (meta: 60.0%–75.0%)
- Aviso — **expert:** bot casual 81.2% (meta: 40.0%–55.0%)
- Aviso — **legend:** bot casual 49.5% (meta: 20.0%–35.0%)

A faixa do bot casual é só aviso até ele ser calibrado com partidas reais (Etapa 8).
