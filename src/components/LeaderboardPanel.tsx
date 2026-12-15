import { Award, Star } from 'lucide-react';
import { MentorLeaderboardRow } from '../types/skillswap';

interface LeaderboardPanelProps {
  rows: MentorLeaderboardRow[];
  activeMemberId: string;
}

export function LeaderboardPanel({ rows, activeMemberId }: LeaderboardPanelProps) {
  return (
    <section
      aria-labelledby="leaderboard-heading"
      className="bg-white border border-slate-200 rounded-xl overflow-hidden"
    >
      <div className="px-5 py-4 border-b border-slate-200 flex items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <Award className="w-4 h-4 text-blue-600 shrink-0" aria-hidden="true" />
          <h2 id="leaderboard-heading" className="text-base font-semibold text-slate-900">
            Top Mentors Leaderboard
          </h2>
        </div>
        <span className="text-xs text-slate-500 whitespace-nowrap">
          Ranked by completed sessions
        </span>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-500">
              <th className="py-2.5 px-5 w-14">Rank</th>
              <th className="py-2.5 px-4">Mentor</th>
              <th className="py-2.5 px-4 text-right">Completed</th>
              <th className="py-2.5 px-4 text-right">Credits Earned</th>
              <th className="py-2.5 px-5 text-right">Avg Rating</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-sm">
            {rows.map((row, idx) => {
              const isCurrent = row.mentorId === activeMemberId;
              return (
                <tr
                  key={row.mentorId}
                  className={isCurrent ? 'bg-blue-50/50' : 'hover:bg-slate-50/80 transition-colors'}
                >
                  <td className="py-2.5 px-5 font-mono tabular-nums text-xs font-semibold text-slate-500">
                    #{idx + 1}
                  </td>
                  <td className="py-2.5 px-4">
                    <div className="font-medium text-slate-900">
                      {row.mentorName}
                      {isCurrent && (
                        <span className="ml-2 text-xs font-normal text-blue-700">(You)</span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500">{row.major}</div>
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                    {row.completedSessions}
                  </td>
                  <td className="py-2.5 px-4 text-right font-mono tabular-nums text-emerald-700 font-medium">
                    +{row.creditsEarned}
                  </td>
                  <td className="py-2.5 px-5 text-right font-mono tabular-nums text-slate-700">
                    {row.totalReviews > 0 ? (
                      <span className="inline-flex items-center justify-end gap-1">
                        <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" aria-hidden="true" />
                        <span>{row.averageRating.toFixed(1)}</span>
                        <span className="text-xs text-slate-400">({row.totalReviews})</span>
                      </span>
                    ) : (
                      <span className="text-xs text-slate-400">No reviews</span>
                    )}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}
