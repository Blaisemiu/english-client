import { inject } from '@angular/core';
import { CanActivateFn, Router, Routes } from '@angular/router';
import { Api } from './api';
import { LoginPage } from './login';
import { ExerciseList } from './exercise-list';
import { ExerciseEditor } from './exercise-editor';
import { ExerciseDetails } from './exercise-details';
import { ReportsPage } from './reports';
import { UsersPage } from './users';

const signedIn: CanActivateFn = () =>
  inject(Api).session() !== null || inject(Router).parseUrl('/login');
const teacher: CanActivateFn = () =>
  inject(Api).session()?.role === 'Teacher' || inject(Router).parseUrl('/exercises');

export const routes: Routes = [
  { path: '', redirectTo: 'exercises', pathMatch: 'full' },
  { path: 'login', component: LoginPage },
  { path: 'register', component: LoginPage },
  { path: 'exercises', component: ExerciseList, canActivate: [signedIn] },
  { path: 'exercises/new', component: ExerciseEditor, canActivate: [signedIn, teacher] },
  { path: 'exercises/:id/edit', component: ExerciseEditor, canActivate: [signedIn, teacher] },
  { path: 'exercises/:id', component: ExerciseDetails, canActivate: [signedIn] },
  { path: 'reports', component: ReportsPage, canActivate: [signedIn] },
  { path: 'users', component: UsersPage, canActivate: [signedIn] },
  { path: '**', redirectTo: 'exercises' },
];
