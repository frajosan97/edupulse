<?php

return [

    'admin' => [
        'roles' => ['admin', 'super_admin'],
        'module' => 'admin',
    ],

    'staff' => [
        'roles' => ['staff', 'teacher', 'lecturer'],
        'module' => null,
    ],

    'student' => [
        'roles' => ['student'],
        'module' => null,
    ],

    'parent' => [
        'roles' => ['parent', 'guardian'],
        'module' => null,
    ],

    'analytics' => [
        'roles' => ['analytics'],
        'module' => 'analytics',
    ],

];
