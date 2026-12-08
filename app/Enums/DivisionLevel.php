<?php

declare(strict_types=1);

namespace App\Enums;

enum DivisionLevel: string
{
    case Faculty = 'faculty';
    case School = 'school';
    case Department = 'department';
    case Programme = 'programme';

    /**
     * Ordered highest → lowest.
     *
     * @return list<self>
     */
    public static function hierarchy(): array
    {
        return [
            self::Faculty,
            self::School,
            self::Department,
            self::Programme,
        ];
    }

    /**
     * Levels at or below the given highest level.
     *
     * @return list<self>
     */
    public static function atOrBelow(self $highest): array
    {
        $hierarchy = self::hierarchy();
        $startIndex = array_search($highest, $hierarchy, true);

        if ($startIndex === false) {
            return $hierarchy;
        }

        return array_slice($hierarchy, $startIndex);
    }

    /**
     * All backing values as a plain array — handy for validation rules.
     *
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }

    public function label(): string
    {
        return match ($this) {
            self::Faculty => 'Faculty',
            self::School => 'School',
            self::Department => 'Department',
            self::Programme => 'Programme (flat)',
        };
    }
}