-- 014_agm_edit_reapproval.sql  (Fasa C)
-- Laporan yang sudah diluluskan Lembaga dibaca umum. Jika tajuk, tahun, ringkasan atau
-- failnya diubah, laporan kembali ke DRAFT dan perlu diluluskan semula.
-- Menggantikan fungsi komib_guard_agm daripada 010; peraturan lain kekal sama.
-- Depends on: 001-013. Idempotent.

CREATE OR REPLACE FUNCTION public.komib_guard_agm()
RETURNS TRIGGER
LANGUAGE plpgsql SECURITY DEFINER SET search_path = public, pg_temp
AS $$
DECLARE
  v_changed BOOLEAN;
BEGIN
  IF auth.uid() IS NOT NULL THEN
    IF OLD.approval_status = 'AGM_ADOPTED' THEN
      RAISE EXCEPTION 'Laporan yang telah diterima pakai AGM dikunci.' USING ERRCODE = '42501';
    END IF;
    IF TG_OP = 'UPDATE' THEN
      v_changed := (to_jsonb(NEW) - ARRAY['approval_status','published_at','updated_at'])
                   IS DISTINCT FROM
                   (to_jsonb(OLD) - ARRAY['approval_status','published_at','updated_at']);
      IF NEW.approval_status = 'AGM_ADOPTED' THEN
        IF OLD.approval_status <> 'BOARD_APPROVED' THEN
          RAISE EXCEPTION 'Laporan mesti diluluskan Lembaga sebelum diterbitkan.' USING ERRCODE = '42501';
        END IF;
        IF v_changed THEN
          RAISE EXCEPTION 'Kandungan tidak boleh diubah semasa penerbitan.' USING ERRCODE = '42501';
        END IF;
      ELSIF v_changed THEN
        NEW.approval_status := 'DRAFT';
      END IF;
    END IF;
  END IF;
  IF TG_OP = 'DELETE' THEN RETURN OLD; END IF;
  RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION public.komib_guard_agm() FROM PUBLIC, anon, authenticated;
