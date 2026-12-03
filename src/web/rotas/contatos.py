from fastapi import APIRouter, Depends, HTTPException

from src.db import conexao
from src.web.seguranca import usuario_atual

router = APIRouter(prefix="/api", tags=["contatos"])


def _pessoa(l) -> dict:
    """Mesmo recorte do /api/pessoas: nome, apelido e a chave da foto.
    Nada de e-mail ou setor, que a pessoa não escolheu expor."""
    return {
        "id": l["id"],
        "nome": l["nome"],
        "apelido": l["apelido"],
        "foto_em": l["foto_em"].isoformat() if l["foto_em"] else None,
    }


@router.get("/contatos")
def listar(usuario=Depends(usuario_atual)):
    """Duas listas, porque são duas perguntas diferentes.

    `suporte` não sai da tabela `contatos`: é quem tem papel de suporte,
    calculado agora. Por isso aparece para TODA conta, inclusive a criada
    amanhã, sem ninguém lembrar de inserir linha.

    `meus` é a agenda. Quem já está em `suporte` sai dela, senão a mesma
    pessoa apareceria duas vezes na tela. E quem foi desativado some das
    duas listas: a linha em `contatos` fica (soft delete não apaga nada),
    só não é mostrada.
    """
    with conexao() as con:
        suporte = con.execute(
            """SELECT id, nome, apelido, foto_em
                 FROM usuarios
                WHERE ativo AND papel = 'suporte' AND id <> %s
                ORDER BY nome""",
            (usuario["id"],),
        ).fetchall()

        meus = con.execute(
            """SELECT u.id, u.nome, u.apelido, u.foto_em
                 FROM contatos c
                 JOIN usuarios u ON u.id = c.contato_id
                WHERE c.usuario_id = %s
                  AND u.ativo
                  AND u.papel <> 'suporte'
                ORDER BY u.nome""",
            (usuario["id"],),
        ).fetchall()

    return {
        "suporte": [_pessoa(l) for l in suporte],
        "meus": [_pessoa(l) for l in meus],
    }


@router.put("/contatos/{contato_id}")
def adicionar(contato_id: int, usuario=Depends(usuario_atual)):
    """PUT pelo mesmo motivo da estrela: adicionar duas vezes deixa o
    mesmo estado, e o ON CONFLICT é quem cumpre isso no banco."""
    if contato_id == usuario["id"]:
        # o banco também recusaria (CHECK usuario_id <> contato_id), mas
        # lá viraria 500. Aqui a frase diz o que aconteceu.
        raise HTTPException(422, "Você não pode adicionar a si mesmo.")

    with conexao() as con:
        existe = con.execute(
            "SELECT 1 FROM usuarios WHERE id = %s AND ativo", (contato_id,)
        ).fetchone()
        if existe is None:
            # id no CAMINHO nomeia um recurso: 404, não 422
            raise HTTPException(404, "Pessoa não encontrada.")

        con.execute(
            """INSERT INTO contatos (usuario_id, contato_id)
               VALUES (%s, %s)
               ON CONFLICT DO NOTHING""",
            (usuario["id"], contato_id),
        )

    return {"salvo": True}


@router.delete("/contatos/{contato_id}")
def remover(contato_id: int, usuario=Depends(usuario_atual)):
    """Idempotente: remover quem já não está na agenda não é erro."""
    with conexao() as con:
        con.execute(
            "DELETE FROM contatos WHERE usuario_id = %s AND contato_id = %s",
            (usuario["id"], contato_id),
        )

    return {"salvo": False}
