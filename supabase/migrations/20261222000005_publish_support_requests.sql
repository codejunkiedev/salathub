-- Every message updates its request's row, so open support pages only watch
-- this table. Subscribers get only the rows their SELECT policy allows.
ALTER PUBLICATION supabase_realtime ADD TABLE public.support_requests;
