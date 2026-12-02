// Локальные превью упражнений — подключайте отсюда при seed и при старте сервера.
// Пути отдаются Express через /assets/, поэтому картинки работают на любом ПК без интернета.
export const exerciseThumbnails = {
 'barbell-squat':'/assets/exercises/barbell-squat.jpg',
 'bench-press':'/assets/exercises/bench-press.png',
 'deadlift':'/assets/exercises/deadlift.jpg',
 'pull-ups':'/assets/exercises/pull-ups.jpg',
 'push-ups':'/assets/exercises/push-ups.png',
 'plank':'/assets/exercises/plank.jpg',
 'dumbbell-press':'/assets/exercises/dumbbell-press.jpg',
 'lunges':'/assets/exercises/lunges.jpg',
 'biceps-curl':'/assets/exercises/biceps-curl.jpg',
 'triceps-extension':'/assets/exercises/triceps-extension.jpg',
 'leg-press':'/assets/exercises/leg-press.jpg',
 'romanian-deadlift':'/assets/exercises/romanian-deadlift.jpg',
 'lateral-raise':'/assets/exercises/lateral-raise.png',
 'bent-over-row':'/assets/exercises/bent-over-row.jpg',
 'dips':'/assets/exercises/dips.jpg',
 'crunch':'/assets/exercises/crunch.jpg',
 'kettlebell-swing':'/assets/exercises/kettlebell-swing.jpg',
 'band-row':'/assets/exercises/band-row.jpg',
 'glute-bridge':'/assets/exercises/glute-bridge.jpg',
 'goblet-squat':'/assets/exercises/goblet-squat.jpg',
 'hammer-curl':'/assets/exercises/hammer-curl.jpg',
 'lat-pulldown':'/assets/exercises/lat-pulldown.jpg',
 'face-pull':'/assets/exercises/face-pull.jpg',
 'calf-raise':'/assets/exercises/calf-raise.jpg',
 'hanging-leg-raise':'/assets/exercises/hanging-leg-raise.jpg',
 'band-walk':'/assets/exercises/band-walk.png',
 'incline-press':'/assets/exercises/incline-press.jpg',
 'bulgarian-squat':'/assets/exercises/bulgarian-squat.jpg'
};

// Заменяет нелокальные/пустые превью на локальные для всех существующих упражнений.
// Вызывается при старте сервера — работает на любом ПК без ручного запуска db:seed.
export async function applyThumbnails(query) {
  let updated = 0;
  for (const [slug, url] of Object.entries(exerciseThumbnails)) {
    const result = await query(
      "UPDATE exercises SET thumbnail_url=$1, updated_at=NOW() WHERE slug=$2 AND (thumbnail_url IS NULL OR thumbnail_url LIKE 'https://images.unsplash.com/%')",
      [url, slug]
    );
    updated += result.rowCount || 0;
  }
  if (updated) console.log(`Thumbnail обновлены: ${updated} упражнений`);
}
