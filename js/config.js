const SUPABASE_URL = "https://yyzsoeltrtzjjxjwkotp.supabase.co";
const SUPABASE_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Inl5enNvZWx0cnR6amp4andrb3RwIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU1NTIxMDYsImV4cCI6MjA5MTEyODEwNn0.bv8cviJDcp-ibHVuuxajB4MhcqKliqnYJFVQhJyHfb4";
const GLOBAL_WORDS = ["algorithm", "binary", "compiler", "database", "encryption", "frontend", "gateway", "hardware", "interface", "javascript", "kernel", "logic", "microchip", "network", "object", "protocol", "query", "runtime", "software", "terminal"];
const MAX_ROUNDS = 3;
const PAGE_LIMIT = 10;
var sbClient = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);
