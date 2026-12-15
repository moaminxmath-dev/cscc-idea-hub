DO $$
DECLARE
    v_m2 uuid;
    v_c uuid;
BEGIN
    SELECT id INTO v_m2 FROM profiles WHERE username = 'member2';
    SELECT id INTO v_c FROM comments LIMIT 1;
    PERFORM set_config('request.jwt.claims.sub', v_m2::text, true);
    SET ROLE authenticated;
    UPDATE comments SET deleted_at = NOW() WHERE id = v_c;
    RAISE NOTICE 'Update successful!';
END $$;
