-- Tags are replaced by the free-text "Mô tả" (images.note), which the library search
-- already covers (search_text = code + title + note). Carry existing tags over so they
-- stay searchable. The tags column is kept (unused) so this is reversible.
update public.images
set note = array_to_string(tags, ', ')
where cardinality(tags) > 0
  and (note is null or btrim(note) = '');
