const { createClient } = require('@supabase/supabase-js');
require('dotenv').config();

<<<<<<< HEAD
// Initialize Supabase client using the service role key, which bypasses Row Level Security (RLS)
=======
>>>>>>> 97ac83c09320221a00798467fe32ec5030356458
const supabase = createClient(
  process.env.SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY
);

module.exports = supabase;
