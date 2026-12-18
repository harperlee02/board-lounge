import { createClient } from '@supabase/supabase-js';

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

// 환경변수가 없으면 온라인 대전만 꺼지고 혼자하기는 그대로 동작
export const supabase = url && key
  ? createClient(url, key, { realtime: { params: { eventsPerSecond: 20 } } })
  : null;
