<?php

namespace App\Http\Controllers\Api\V1;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\User;
use Illuminate\Support\Str;

class AlumniController extends Controller
{
    public function index(Request $request)
    {
        $q = User::query()->where('role', '!=', 'admin');
        // Only approved alumni
        $q->where(function ($w) {
            $w->where('is_approved', true)->orWhere('status', 'approved');
        });
        if ($request->filled('q')) {
            $needle = Str::lower($request->get('q'));
            $wildcard = "%{$needle}%";
            $q->where(function ($inner) use ($wildcard) {
                $inner->whereRaw('LOWER(name) like ?', [$wildcard])
                    ->orWhereRaw('LOWER(email) like ?', [$wildcard])
                    ->orWhereRaw('LOWER(program) like ?', [$wildcard]);
            });
        } elseif ($request->filled('name')) {
            $name = $request->get('name');
            $q->where('name', 'like', "%$name%");
        }
        if ($request->filled('batch_year')) {
            $q->where('batch_year', $request->integer('batch_year'));
        }
        if ($request->filled('program_id')) {
            $q->where('program_id', $request->integer('program_id'));
        } elseif ($request->filled('program')) {
            $program = $request->get('program');
            $q->where('program', 'like', "%{$program}%");
        }
        if ($request->filled('college_id')) {
            $q->where('college_id', $request->integer('college_id'));
        } elseif ($request->filled('college')) {
            $college = $request->get('college');
            $q->where(function ($inner) use ($college) {
                $inner->where('college', 'like', "%{$college}%")
                    ->orWhere('program', 'like', "%{$college}%");
            });
        }
        if ($request->filled('section_id')) {
            $q->where('section_id', $request->integer('section_id'));
        } elseif ($request->filled('section')) {
            $section = $request->get('section');
            $q->where('section', 'like', "%{$section}%");
        }
        if ($request->filled('employment_status')) {
            $q->where('employment_status', $request->get('employment_status'));
        }
        $perPage = (int) $request->get('per_page', 30);
        if ($request->boolean('all')) {
            $perPage = max($q->count(), 1);
        }
        $perPage = max(10, min($perPage, 500));

        $selectColumns = [
            'id',
            'name',
            'email',
            'batch_year',
            'program',
            'program_id',
            'college',
            'college_id',
            'section',
            'section_id',
            'employment_status',
            'employment_reason',
            'company',
            'position',
            'contact',
            'contact_number',
            'phone',
            'phone_number',
            'profile_photo_path',
            'updated_at',
            'created_at',
        ];

        $alumni = $q->select($selectColumns)->orderBy('name')->paginate($perPage);
        return response()->json($alumni);
    }
}
