-- El rol "integrante" se divide en "socio" y "developer". Los integrantes actuales pasan a developer.
ALTER TABLE usuarios DROP CONSTRAINT IF EXISTS usuarios_rol_check;
UPDATE usuarios SET rol = 'developer' WHERE rol = 'integrante';
ALTER TABLE usuarios ADD CONSTRAINT usuarios_rol_check CHECK (rol IN ('cliente', 'developer', 'socio', 'admin'));
