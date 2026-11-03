<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Membatasi rute menurut peran, contoh: ->middleware('role:admin,lurah').
 */
class EnsureUserHasRole
{
    public function handle(Request $request, Closure $next, string ...$roles): Response
    {
        $role = $request->user()?->role->value;

        abort_unless($role !== null && in_array($role, $roles, true), 403, 'Halaman ini tidak tersedia untuk peran Anda.');

        return $next($request);
    }
}
