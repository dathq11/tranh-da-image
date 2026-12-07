-- Standard color palette and sample stone types (CLAUDE.md §5).

insert into public.colors (slug, name_vi, hex, sort) values
  ('trang',      'Trắng',          '#F4F3EF', 10),
  ('kem',        'Kem/Be',         '#E6D8BE', 20),
  ('xam',        'Xám',            '#9C9C98', 30),
  ('den',        'Đen',            '#1E1E1E', 40),
  ('nau',        'Nâu',            '#7A5436', 50),
  ('vang',       'Vàng',           '#D6B04C', 60),
  ('cam',        'Cam',            '#C9773B', 70),
  ('do',         'Đỏ',             '#9E3A32', 80),
  ('hong',       'Hồng',           '#D7A3A2', 90),
  ('xanh-la',    'Xanh lá',        '#4F7A52', 100),
  ('xanh-duong', 'Xanh dương',     '#3E6B96', 110),
  ('tim',        'Tím',            '#6E5582', 120),
  ('da-sac',     'Đa sắc/Vân mây', '#B5AFA4', 130)
on conflict (slug) do update
  set name_vi = excluded.name_vi, hex = excluded.hex, sort = excluded.sort;

insert into public.stone_types (slug, name_vi) values
  ('marble',     'Marble (cẩm thạch)'),
  ('granite',    'Granite'),
  ('onyx',       'Onyx (đá xuyên sáng)'),
  ('travertine', 'Travertine'),
  ('quartz',     'Thạch anh'),
  ('nhan-tao',   'Đá nhân tạo')
on conflict (slug) do update set name_vi = excluded.name_vi;
