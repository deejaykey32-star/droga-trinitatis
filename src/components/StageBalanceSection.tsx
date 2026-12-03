import { computeStageBalances } from '../data/pilgrimageData';
import { StageId } from '../data/types';

interface StageBalanceSectionProps {
  includeLeapDay: boolean;
  onSelectStage: (stageId: StageId) => void;
}

export function StageBalanceSection({ includeLeapDay, onSelectStage }: StageBalanceSectionProps) {
  const { rows, totals } = computeStageBalances();

  return (
    <section id="bilans" className="py-16 md:py-24 border-b border-[#DFD8CA]">
      <div className="max-w-[1200px] mx-auto px-4 sm:px-6 lg:px-8">
        <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs tracking-widest text-[#57534E] font-medium mb-2">
              Część II · Podsumowanie etapów i bilans kilometrów
            </p>
            <h2 className="text-3xl sm:text-4xl font-serif font-semibold text-[#1C1917]">
              Tabela Zbiorcza Głównych Odcinków (365 dni{includeLeapDay ? ' + 29 II' : ''})
            </h2>
          </div>
          <p className="text-xs text-[#57534E] max-w-sm">
            Wszystkie sumy są wyliczane bezpośrednio z dziennego harmonogramu postojów. Kliknij wybrany etap, aby
            przejść do jego tabeli dzień po dniu.
          </p>
        </div>

        <div className="overflow-x-auto border border-[#DFD8CA] bg-[#FBF9F5]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-[#D5CCBC] bg-[#F2EDE4] text-xs font-medium text-[#44403C]">
                <th className="py-3.5 px-4 whitespace-nowrap">Etap</th>
                <th className="py-3.5 px-4 whitespace-nowrap">Daty</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Dni</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Marsz (km)</th>
                <th className="py-3.5 px-4 text-right whitespace-nowrap">Śr. km/dz.</th>
                <th className="py-3.5 px-4">Kluczowe punkty i sens etapu</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E7E1D6] text-sm">
              {rows.map((row) => {
                const displayDays = includeLeapDay ? row.daysLeap : row.daysRegular;
                return (
                  <tr
                    key={row.stage.id}
                    onClick={() => onSelectStage(row.stage.id)}
                    className="hover:bg-[#F2EDE4]/70 cursor-pointer transition-colors"
                  >
                    <td className="py-4 px-4 align-top">
                      <div className="text-xs text-[#8C3B1A] font-medium">
                        {row.stage.roman}. {row.stage.triangle}
                      </div>
                      <div className="font-serif text-base font-semibold text-[#1C1917] mt-0.5">
                        {row.stage.name}
                      </div>
                    </td>
                    <td className="py-4 px-4 align-top font-mono text-xs text-[#44403C] whitespace-nowrap tabular-nums">
                      {row.stage.dateRange}
                    </td>
                    <td className="py-4 px-4 align-top font-mono text-sm text-right text-[#1C1917] whitespace-nowrap tabular-nums">
                      {displayDays}
                    </td>
                    <td className="py-4 px-4 align-top font-mono text-sm text-right text-[#1C1917] whitespace-nowrap tabular-nums">
                      {row.walkingKm > 0 ? (
                        <span>{row.walkingKm.toLocaleString('pl-PL')} km</span>
                      ) : row.seaKm > 0 ? (
                        <span className="text-[#1E3A8A]">0 km ({row.seaKm.toLocaleString('pl-PL')} km morzem)</span>
                      ) : (
                        <span className="text-[#8C3B1A]">0 km (postój)</span>
                      )}
                    </td>
                    <td className="py-4 px-4 align-top font-mono text-xs text-right text-[#57534E] whitespace-nowrap tabular-nums">
                      {row.avgKmPerWalkingDay > 0 ? `${row.avgKmPerWalkingDay.toFixed(1)} km` : '—'}
                    </td>
                    <td className="py-4 px-4 align-top text-xs text-[#44403C] leading-relaxed max-w-md">
                      <div>{row.stage.keyPoints}</div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-[#1C1917]/25 bg-[#F2EDE4] font-semibold text-[#1C1917]">
                <td className="py-4 px-4 font-serif text-base" colSpan={2}>
                  Bilans całkowity (0% transportu kołowego · 3× Kochłowice)
                </td>
                <td className="py-4 px-4 text-right font-mono text-sm tabular-nums whitespace-nowrap">
                  {includeLeapDay ? totals.daysLeap : totals.daysRegular} dni
                </td>
                <td className="py-4 px-4 text-right font-mono text-sm tabular-nums whitespace-nowrap">
                  {totals.walkingKm.toLocaleString('pl-PL')} km
                </td>
                <td className="py-4 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap text-[#44403C]">
                  {totals.avgKmPerWalkingDay.toFixed(1)} km/dz.
                </td>
                <td className="py-4 px-4 text-xs font-normal text-[#44403C]">
                  {totals.walkingDays} dni marszu · {totals.pauseDaysRegular} dni przerwy zimowej (Rzym) ·{' '}
                  {totals.seaDays} dni na morzu ({totals.seaKm.toLocaleString('pl-PL')} km)
                  {includeLeapDay ? ' · +1 dzień przestępny 29 II (Golgota, 0 km)' : ''}
                </td>
              </tr>
            </tfoot>
          </table>
        </div>
      </div>
    </section>
  );
}
