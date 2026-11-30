-- 30/11/2026: baja de Sara (ya no puede entrar en la app; sus datos antiguos siguen contando)
delete from public.miembros_permitidos where email = 'sarakristine.ovalle@alumni.mondragon.edu';
delete from public.perfiles where email = 'sarakristine.ovalle@alumni.mondragon.edu';
delete from auth.users where email = 'sarakristine.ovalle@alumni.mondragon.edu';
